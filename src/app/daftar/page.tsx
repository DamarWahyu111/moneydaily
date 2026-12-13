"use client";

import { registerAction } from "@/actions/auth";
import { Button, Field, inputClass } from "@/components/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [demo, setDemo] = useState(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    const res = await registerAction({ name, email, password, demo });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace("/beranda");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <p className="text-sm text-teal">Kas Harian</p>
      <h1 className="mt-1 text-3xl font-semibold text-navy">Buat akun</h1>
      <p className="mt-2 text-muted">Gratis. Data kamu terpisah per akun.</p>
      <form onSubmit={onSubmit} className="mt-8 space-y-4">
        {error ? <p className="text-sm text-expense">{error}</p> : null}
        <Field label="Nama">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
        </Field>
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
            minLength={6}
            required
          />
        </Field>
        <label className="flex items-center gap-2 text-sm text-navy">
          <input
            type="checkbox"
            checked={demo}
            onChange={(e) => setDemo(e.target.checked)}
          />
          Isi contoh transaksi biar langsung kelihatan
        </label>
        <Button type="submit" disabled={busy} className="w-full">
          {busy ? "Mendaftar…" : "Daftar"}
        </Button>
      </form>
      <p className="mt-6 text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-medium text-teal">
          Masuk
        </Link>
      </p>
    </main>
  );
}
