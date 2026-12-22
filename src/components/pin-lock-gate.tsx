"use client";

import { Button, Card } from "@/components/ui";
import { markAppUnlocked, verifyAppPin } from "@/lib/pin-lock";
import { useState } from "react";

export function PinLockGate({
  userId,
  userName,
  onUnlock,
  onLogout,
}: {
  userId: string;
  userName?: string;
  onUnlock: () => void;
  onLogout: () => Promise<void>;
}) {
  const [pin, setPin] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pin.length < 4) {
      setError("Masukkan PIN 4–6 digit.");
      return;
    }
    setError("");
    setBusy(true);
    const ok = await verifyAppPin(userId, pin);
    setBusy(false);
    if (!ok) {
      setError("PIN salah. Coba lagi.");
      setPin("");
      return;
    }
    markAppUnlocked(userId);
    onUnlock();
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-cream px-5">
      <div className="w-full max-w-[380px] space-y-5">
        <div className="text-center">
          <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-teal text-white shadow-card">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
              <rect
                x="5"
                y="11"
                width="14"
                height="9"
                rx="2.5"
                stroke="currentColor"
                strokeWidth="1.8"
              />
              <path
                d="M8 11V8a4 4 0 0 1 8 0v3"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
              />
            </svg>
          </div>
          <p className="text-xs font-medium uppercase tracking-wider text-teal">
            Kas Harian
          </p>
          <h1 className="mt-1 text-xl font-semibold text-navy">
            Masukkan PIN{userName ? `, ${userName.split(" ")[0]}` : ""}
          </h1>
          <p className="mt-1 text-xs text-muted">
            Aplikasi terkunci untuk menjaga privasi saldomu.
          </p>
        </div>

        <Card className="p-5">
          <form onSubmit={submit} className="space-y-4">
            {error ? (
              <p className="rounded-xl bg-expense/10 px-3 py-2 text-center text-xs text-expense">
                {error}
              </p>
            ) : null}

            <input
              type="password"
              inputMode="numeric"
              pattern="[0-9]*"
              maxLength={6}
              autoFocus
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))}
              placeholder="••••"
              className="h-14 w-full rounded-xl border border-line bg-cream/40 px-4 text-center text-2xl font-semibold tracking-[0.5em] text-navy outline-none focus:border-teal"
            />

            <Button
              type="submit"
              disabled={busy || pin.length < 4}
              className="w-full"
            >
              {busy ? "Memeriksa…" : "Buka aplikasi"}
            </Button>
          </form>
        </Card>

        <button
          type="button"
          onClick={() => void onLogout()}
          className="block w-full text-center text-xs text-muted underline"
        >
          Lupa PIN? Keluar &amp; masuk ulang
        </button>
      </div>
    </div>
  );
}
