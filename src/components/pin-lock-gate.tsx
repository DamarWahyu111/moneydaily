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
  const [recoveryOpen, setRecoveryOpen] = useState(false);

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

  if (recoveryOpen) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-cream px-5">
        <div className="w-full max-w-[380px] space-y-5">
          <button
            type="button"
            onClick={() => setRecoveryOpen(false)}
            className="text-sm font-medium text-teal"
          >
            ← Kembali ke PIN
          </button>
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-teal">Keamanan akun</p>
            <h1 className="mt-1 text-xl font-semibold text-navy">Lupa PIN?</h1>
            <p className="mt-1 text-sm text-muted">
              Pilih metode pemulihan. Setelah identitas terverifikasi, kamu dapat membuat PIN baru.
            </p>
          </div>
          <Card className="space-y-3 p-5">
            <RecoveryOption
              title="Kode ke email"
              description="Kirim kode OTP ke email akun yang sudah terverifikasi."
              icon="✉"
            />
            <RecoveryOption
              title="Kode SMS"
              description="Kirim kode OTP ke nomor HP yang sudah terverifikasi."
              icon="▣"
            />
            <p className="rounded-xl bg-cream-2 px-3 py-2.5 text-xs leading-5 text-muted">
              Segera hadir. OTP email dan SMS belum diaktifkan karena layanan pengirim kode belum dikonfigurasi.
            </p>
          </Card>
          <button
            type="button"
            onClick={() => void onLogout()}
            className="block w-full text-center text-xs text-muted underline"
          >
            Keluar dari akun ini
          </button>
        </div>
      </div>
    );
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
          onClick={() => setRecoveryOpen(true)}
          className="block w-full text-center text-xs text-muted underline"
        >
          Lupa PIN?
        </button>
      </div>
    </div>
  );
}

function RecoveryOption({
  title,
  description,
  icon,
}: {
  title: string;
  description: string;
  icon: string;
}) {
  return (
    <button
      type="button"
      disabled
      aria-label={`${title} — segera hadir`}
      className="flex w-full items-center gap-3 rounded-xl border border-line bg-white px-3 py-3 text-left opacity-70"
    >
      <span className="grid h-10 w-10 place-items-center rounded-xl bg-cream-2 text-lg text-brown" aria-hidden>{icon}</span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium text-navy">{title}</span>
        <span className="mt-0.5 block text-xs leading-4 text-muted">{description}</span>
      </span>
      <span className="rounded-full bg-cream-2 px-2 py-1 text-[10px] font-medium text-muted">Segera hadir</span>
    </button>
  );
}
