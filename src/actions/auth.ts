"use server";

import { emptyState } from "@/lib/defaults";
import { uid } from "@/lib/ids";
import { hashPassword, verifyPassword } from "@/lib/password";
import {
  clearSessionCookie,
  readUserId,
  setSessionCookie,
} from "@/lib/session";
import {
  consumeAuthCode,
  deleteUserById,
  findUserByEmail,
  findUserById,
  insertUser,
  loadFreshState,
  markUserEmailVerified,
  saveAuthCode,
  updateUserName,
  updateUserAvatar,
  updateUserPasswordHash,
  usingNeon,
} from "@/lib/store";
import type { ActionResult, PublicUser } from "@/lib/types";
import { randomInt } from "crypto";

function publicUser(
  id: string,
  email: string,
  name: string,
  emailVerified = false,
  avatarData?: string,
): PublicUser {
  return { id, email, name, emailVerified, avatarData, usingNeon: usingNeon() };
}

const GMAIL_RE = /^[a-z0-9._%+-]+@gmail\.com$/;

function passwordError(password: string) {
  if (password.length < 8) return "Kata sandi minimal 8 karakter.";
  if (!/[a-z]/.test(password)) return "Kata sandi harus memiliki huruf kecil.";
  if (!/[A-Z]/.test(password)) return "Kata sandi harus memiliki huruf besar.";
  if (!/\d/.test(password)) return "Kata sandi harus memiliki angka.";
  if (!/[^A-Za-z0-9]/.test(password)) return "Kata sandi harus memiliki simbol.";
  if (/^(password|qwerty|123456|kas-harian)/i.test(password)) {
    return "Gunakan kata sandi yang tidak mudah ditebak.";
  }
  return null;
}

async function sendOtpEmail(
  to: string,
  subject: string,
  code: string,
): Promise<{ sent: boolean; reason?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { sent: false };
  const from = process.env.EMAIL_FROM || "Kas Harian <onboarding@resend.dev>";
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to,
        subject,
        text: `Kode verifikasi Kas Harian kamu: ${code}\nBerlaku selama 15 menit.`,
      }),
    });
    if (res.ok) return { sent: true };
    const errBody = await res.text();
    return { sent: false, reason: errBody.slice(0, 180) };
  } catch (e) {
    return {
      sent: false,
      reason: e instanceof Error ? e.message : "Gagal menghubungi Resend",
    };
  }
}

export async function registerAction(form: {
  name: string;
  email: string;
  password: string;
  confirmPassword: string;
  privacyAccepted: boolean;
}): Promise<ActionResult> {
  const name = form.name.trim();
  const email = form.email.trim().toLowerCase();
  const password = form.password;
  const confirmPassword = form.confirmPassword;

  if (name.length < 2) return { ok: false, error: "Nama minimal 2 huruf." };
  if (!GMAIL_RE.test(email)) {
    return { ok: false, error: "Email harus menggunakan @gmail.com." };
  }
  const passwordValidationError = passwordError(password);
  if (passwordValidationError) return { ok: false, error: passwordValidationError };
  if (password !== confirmPassword) {
    return { ok: false, error: "Kata sandi dan ulangi kata sandi tidak sama." };
  }
  if (!form.privacyAccepted) {
    return { ok: false, error: "Setujui kebijakan privasi untuk melanjutkan." };
  }

  try {
    const exists = await findUserByEmail(email);
    if (exists) return { ok: false, error: "Email sudah terdaftar." };

    const user = {
      id: uid(),
      email,
      name,
      passwordHash: await hashPassword(password),
      emailVerified: false,
      state: emptyState(),
      createdAt: new Date().toISOString(),
    };
    await insertUser(user);
    return {
      ok: true,
      state: user.state,
      user: publicUser(user.id, email, name, false),
    };
  } catch (error) {
    console.error("Registration database error", error);
    return {
      ok: false,
      error: "Akun belum dapat disimpan. Silakan coba lagi beberapa saat lagi.",
    };
  }
}

export async function loginAction(form: {
  email: string;
  password: string;
}): Promise<ActionResult> {
  const email = form.email.trim().toLowerCase();
  if (!email || !form.password) {
    return { ok: false, error: "Email dan kata sandi wajib diisi." };
  }
  const user = await findUserByEmail(email);
  if (!user) return { ok: false, error: "Email atau kata sandi salah." };
  const ok = await verifyPassword(form.password, user.passwordHash);
  if (!ok) return { ok: false, error: "Email atau kata sandi salah." };
  const token = await setSessionCookie(user.id);
  const fresh = await loadFreshState(user.id);
  return {
    ok: true,
    token,
    state: fresh?.state ?? user.state,
    user: publicUser(
      user.id,
      user.email,
      user.name,
      Boolean(user.emailVerified),
      user.avatarData,
    ),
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
    user: publicUser(
      fresh.user.id,
      fresh.user.email,
      fresh.user.name,
      Boolean(fresh.user.emailVerified),
      fresh.user.avatarData,
    ),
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

export async function updateProfileAction(nameInput: string): Promise<ActionResult> {
  const user = await requireUser();
  const name = nameInput.trim();
  if (name.length < 2) return { ok: false, error: "Nama minimal 2 huruf." };
  await updateUserName(user.id, name);
  return {
    ok: true,
    state: user.state,
    user: publicUser(user.id, user.email, name, Boolean(user.emailVerified), user.avatarData),
  };
}

export async function updateProfileAvatarAction(imageData: string): Promise<ActionResult> {
  const user = await requireUser();
  const match = imageData.match(/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/=]+)$/);
  if (!match) return { ok: false, error: "Pilih foto JPG, PNG, atau WebP yang valid." };

  const byteSize = Math.floor((match[2].length * 3) / 4);
  if (byteSize > 1_500_000) {
    return { ok: false, error: "Ukuran foto maksimal 1,5 MB." };
  }

  await updateUserAvatar(user.id, imageData);
  return {
    ok: true,
    state: user.state,
    user: publicUser(user.id, user.email, user.name, Boolean(user.emailVerified), imageData),
  };
}

export async function changePasswordAction(input: {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser();
  const valid = await verifyPassword(input.currentPassword, user.passwordHash);
  if (!valid) return { ok: false, error: "Kata sandi lama salah." };
  const passwordValidationError = passwordError(input.newPassword);
  if (passwordValidationError) return { ok: false, error: passwordValidationError };
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: "Kata sandi baru dan ulangi tidak sama." };
  }
  await updateUserPasswordHash(user.id, await hashPassword(input.newPassword));
  return { ok: true };
}

export async function requestPasswordResetAction(
  emailInput: string,
): Promise<
  | { ok: true; sentViaEmail: boolean; devCode?: string; emailError?: string }
  | { ok: false; error: string }
> {
  const email = emailInput.trim().toLowerCase();
  if (!GMAIL_RE.test(email)) {
    return { ok: false, error: "Masukkan alamat email @gmail.com." };
  }
  const user = await findUserByEmail(email);
  if (!user) {
    return { ok: false, error: "Email tidak terdaftar." };
  }
  const code = String(randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await saveAuthCode(uid(), email, "reset", code, expiresAt);
  const mail = await sendOtpEmail(
    email,
    "Kode Reset Kata Sandi Kas Harian",
    code,
  );
  return mail.sent
    ? { ok: true, sentViaEmail: true }
    : { ok: true, sentViaEmail: false, devCode: code, emailError: mail.reason };
}

export async function resetPasswordAction(input: {
  email: string;
  code: string;
  newPassword: string;
  confirmPassword: string;
}): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = input.email.trim().toLowerCase();
  const passwordValidationError = passwordError(input.newPassword);
  if (passwordValidationError) return { ok: false, error: passwordValidationError };
  if (input.newPassword !== input.confirmPassword) {
    return { ok: false, error: "Kata sandi baru dan ulangi tidak sama." };
  }
  const user = await findUserByEmail(email);
  if (!user) return { ok: false, error: "Email tidak terdaftar." };
  const ok = await consumeAuthCode(email, "reset", input.code.trim());
  if (!ok) return { ok: false, error: "Kode salah atau sudah kedaluwarsa." };
  await updateUserPasswordHash(user.id, await hashPassword(input.newPassword));
  return { ok: true };
}

export async function requestEmailVerificationAction(): Promise<
  | { ok: true; sentViaEmail: boolean; devCode?: string; emailError?: string }
  | { ok: false; error: string }
> {
  const user = await requireUser();
  const code = String(randomInt(100000, 999999));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await saveAuthCode(uid(), user.email, "verify", code, expiresAt);
  const mail = await sendOtpEmail(
    user.email,
    "Kode Verifikasi Gmail Kas Harian",
    code,
  );
  return mail.sent
    ? { ok: true, sentViaEmail: true }
    : { ok: true, sentViaEmail: false, devCode: code, emailError: mail.reason };
}

export async function confirmEmailVerificationAction(
  code: string,
): Promise<ActionResult> {
  const user = await requireUser();
  const ok = await consumeAuthCode(user.email, "verify", code.trim());
  if (!ok) return { ok: false, error: "Kode salah atau sudah kedaluwarsa." };
  await markUserEmailVerified(user.id);
  return {
    ok: true,
    state: user.state,
    user: publicUser(user.id, user.email, user.name, true, user.avatarData),
  };
}

export async function deleteAccountAction(
  password: string,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const user = await requireUser();
  if (!password) {
    return { ok: false, error: "Masukkan kata sandi untuk konfirmasi." };
  }
  const valid = await verifyPassword(password, user.passwordHash);
  if (!valid) {
    return { ok: false, error: "Kata sandi salah." };
  }
  await deleteUserById(user.id, user.email);
  await clearSessionCookie();
  return { ok: true };
}
