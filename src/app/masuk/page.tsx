"use client";

import { loginAction } from "@/actions/auth";
import { PasswordInput } from "@/components/password-input";
import { saveClientSessionToken } from "@/components/session-bridge";
import { Button, Card, Field, inputClass } from "@/components/ui";
import { lockAllApps } from "@/lib/pin-lock";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function MasukPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    let res;
    try {
      res = await loginAction({ email, password });
    } catch {
      setBusy(false);
      setError("Login belum dapat diproses. Coba lagi.");
      return;
    }
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    // A password login must not inherit an unlock left by a prior app visit.
    lockAllApps();
    saveClientSessionToken(res.token);
    router.replace("/beranda");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5 py-10">
      {busy ? <div className="login-progress" role="status" aria-label="Memproses login"><span /></div> : null}
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal text-white shadow-card">
          <WalletBadgeIcon />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-teal">
            Kas Harian
          </p>
          <h1 className="text-2xl font-semibold text-navy">Selamat datang</h1>
        </div>
      </div>

      <Card className="p-5">
        <p className="text-sm text-muted">
          Masuk untuk mencatat dan memantau keuangan harianmu.
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {error ? (
            <p className="rounded-xl bg-expense/10 px-3 py-2.5 text-sm text-expense">
              {error}
            </p>
          ) : null}

          <Field label="Email Gmail">
            <input
              className={inputClass}
              type="email"
              autoComplete="username"
              placeholder="nama@gmail.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </Field>

          <div className="space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted">Kata sandi</span>
              <Link
                href="/lupa-sandi"
                className="text-xs font-medium text-muted"
              >
                Lupa sandi? (Coming soon)
              </Link>
            </div>
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="current-password"
              placeholder="Masukkan kata sandi"
              required
            />
          </div>

          <Button type="submit" disabled={busy} className="mt-2 w-full">Masuk</Button>
        </form>
      </Card>

      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-semibold text-teal">
          Daftar sekarang
        </Link>
      </p>
    </main>
  );
}

function WalletBadgeIcon() {
  return (
    <svg width="22" height="22" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect
        x="3"
        y="6"
        width="18"
        height="13"
        rx="2.5"
        stroke="currentColor"
        strokeWidth="1.8"
      />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
