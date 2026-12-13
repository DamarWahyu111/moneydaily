"use client";

import { loginAction } from "@/actions/auth";
import { Button, Field, inputClass } from "@/components/ui";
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
    setBusy(true);
    const res = await loginAction({ email, password });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace("/beranda");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5">
      <p className="text-sm text-teal">Kas Harian</p>
      <h1 className="mt-1 text-3xl font-semibold text-navy">Masuk dulu</h1>
      <p className="mt-2 text-muted">Catat uang masuk dan keluar tanpa ribet.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {error ? <p className="text-sm text-expense">{error}</p> : null}
        <Field label="Email">
          <input
            className={inputClass}
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
        </Field>
        <Field label="Kata sandi">
          <input
            className={inputClass}
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
          />
        </Field>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Masuk…" : "Masuk"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Belum punya akun?{" "}
        <Link href="/daftar" className="font-medium text-teal">
          Daftar
        </Link>
      </p>
    </main>
  );
}
