"use server";

import { demoState, emptyState } from "@/lib/defaults";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  clearSessionCookie,
  readUserId,
  setSessionCookie,
} from "@/lib/session";
import {
  findUserByEmail,
  findUserById,
  insertUser,
  loadFreshState,
  usingNeon,
} from "@/lib/store";
import { uid } from "@/lib/ids";
import type { ActionResult, PublicUser } from "@/lib/types";

function publicUser(id: string, email: string, name: string): PublicUser {
  return { id, email, name, usingNeon: usingNeon() };
}

export async function registerAction(form: {
  name: string;
  email: string;
  password: string;
  demo?: boolean;
}): Promise<ActionResult> {
  const name = form.name.trim();
  const email = form.email.trim().toLowerCase();
  const password = form.password;
  if (name.length < 2) return { ok: false, error: "Nama minimal 2 huruf." };
  if (!email.includes("@")) return { ok: false, error: "Email tidak valid." };
  if (password.length < 6)
    return { ok: false, error: "Kata sandi minimal 6 karakter." };

  const exists = await findUserByEmail(email);
  if (exists) return { ok: false, error: "Email sudah terdaftar." };

  const user = {
    id: uid(),
    email,
    name,
    passwordHash: await hashPassword(password),
    state: form.demo ? demoState() : emptyState(),
    createdAt: new Date().toISOString(),
  };
  await insertUser(user);
  await setSessionCookie(user.id);
  return { ok: true, state: user.state, user: publicUser(user.id, email, name) };
}

export async function loginAction(form: {
  email: string;
  password: string;
}): Promise<ActionResult> {
  const email = form.email.trim().toLowerCase();
  const user = await findUserByEmail(email);
  if (!user) return { ok: false, error: "Email atau kata sandi salah." };
  const ok = await verifyPassword(form.password, user.passwordHash);
  if (!ok) return { ok: false, error: "Email atau kata sandi salah." };
  await setSessionCookie(user.id);
  const fresh = await loadFreshState(user.id);
  return {
    ok: true,
    state: fresh?.state ?? user.state,
    user: publicUser(user.id, user.email, user.name),
  };
}

export async function logoutAction() {
  await clearSessionCookie();
}

export async function bootstrapAction(): Promise<ActionResult> {
  const id = await readUserId();
  if (!id) return { ok: false, error: "Belum masuk." };
  const fresh = await loadFreshState(id);
  if (!fresh) return { ok: false, error: "Sesi tidak valid." };
  return {
    ok: true,
    state: fresh.state,
    user: publicUser(fresh.user.id, fresh.user.email, fresh.user.name),
  };
}

export async function currentUserId() {
  return readUserId();
}

export async function requireUser() {
  const id = await readUserId();
  if (!id) throw new Error("Belum masuk.");
  const user = await findUserById(id);
  if (!user) throw new Error("Sesi tidak valid.");
  return user;
}
