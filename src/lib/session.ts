import { SignJWT, jwtVerify } from "jose";
import { cookies, headers } from "next/headers";

const COOKIE = "kas_session";

function secret() {
  return new TextEncoder().encode(
    process.env.AUTH_SECRET || "dev-kas-harian-ganti-saat-produksi",
  );
}

export async function signSession(userId: string) {
  return new SignJWT({ sub: userId })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("30d")
    .sign(secret());
}

export async function readUserId() {
  const jar = await cookies();
  let token = jar.get(COOKIE)?.value;
  if (!token) {
    const h = await headers();
    token = h.get("x-kas-session") ?? undefined;
  }
  if (!token) return null;
  try {
    const { payload } = await jwtVerify(token, secret());
    return typeof payload.sub === "string" ? payload.sub : null;
  } catch {
    return null;
  }
}

export async function setSessionCookie(userId: string) {
  const token = await signSession(userId);
  const jar = await cookies();
  jar.set(COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 30,
  });
  return token;
}

export async function clearSessionCookie() {
  const jar = await cookies();
  jar.delete(COOKIE);
}
