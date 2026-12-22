const pinHashKey = (userId: string) => `kas_pin_hash_${userId}`;
const pinUnlockedKey = (userId: string) => `kas_pin_unlocked_${userId}`;

async function hashPin(userId: string, pin: string): Promise<string> {
  const input = `${userId}:${pin}:kas-harian`;
  if (typeof crypto !== "undefined" && crypto.subtle) {
    const data = new TextEncoder().encode(input);
    const digest = await crypto.subtle.digest("SHA-256", data);
    return Array.from(new Uint8Array(digest))
      .map((b) => b.toString(16).padStart(2, "0"))
      .join("");
  }
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return `fnv_${(h >>> 0).toString(16)}`;
}

export function isValidPin(pin: string) {
  return /^\d{4,6}$/.test(pin);
}

export function hasAppPin(userId: string) {
  if (typeof window === "undefined") return false;
  try {
    return Boolean(localStorage.getItem(pinHashKey(userId)));
  } catch {
    return false;
  }
}

export function isAppUnlocked(userId: string) {
  if (typeof window === "undefined") return true;
  if (!hasAppPin(userId)) return true;
  try {
    return sessionStorage.getItem(pinUnlockedKey(userId)) === "1";
  } catch {
    return false;
  }
}

export function markAppUnlocked(userId: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(pinUnlockedKey(userId), "1");
  } catch {}
}

export function lockAppNow(userId: string) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.removeItem(pinUnlockedKey(userId));
  } catch {}
}

/**
 * A successful password login starts a fresh app session. Never carry an
 * earlier PIN unlock into that new session (for example after sign-out).
 */
export function lockAllApps() {
  if (typeof window === "undefined") return;
  try {
    const keys = Array.from({ length: sessionStorage.length }, (_, index) =>
      sessionStorage.key(index),
    );
    keys.forEach((key) => {
      if (key?.startsWith("kas_pin_unlocked_")) sessionStorage.removeItem(key);
    });
  } catch {
    // The app will still require a PIN when session storage is unavailable.
  }
}

export async function setAppPin(userId: string, pin: string) {
  const hash = await hashPin(userId, pin);
  localStorage.setItem(pinHashKey(userId), hash);
  markAppUnlocked(userId);
}

export async function verifyAppPin(userId: string, pin: string) {
  const stored = localStorage.getItem(pinHashKey(userId));
  if (!stored) return true;
  const hash = await hashPin(userId, pin);
  return stored === hash;
}

export function removeAppPin(userId: string) {
  localStorage.removeItem(pinHashKey(userId));
  lockAppNow(userId);
}
