"use client";

import {
  requestPasswordResetAction,
  resetPasswordAction,
} from "@/actions/auth";
import { PasswordInput } from "@/components/password-input";
import { Button, Card, Field, inputClass } from "@/components/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function LupaSandiPage() {
  const router = useRouter();
  const [step, setStep] = useState<"request" | "confirm">("request");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [devHint, setDevHint] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function onRequest(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await requestPasswordResetAction(email);
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    if (res.devCode) {
      setDevHint(`Mode lokal tanpa SMTP: kode reset kamu ${res.devCode}`);
    } else {
      setDevHint("Kode 6 digit sudah dikirim ke Gmail kamu.");
    }
    setStep("confirm");
  }

  async function onReset(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setBusy(true);
    const res = await resetPasswordAction({
      email,
      code,
      newPassword,
      confirmPassword,
    });
    setBusy(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace("/masuk");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <div className="mb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-teal">
          Kas Harian
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">
          Reset kata sandi
        </h1>
      </div>

      <Card className="p-5">
        <p className="text-sm text-muted">
          Masukkan email Gmail yang terdaftar untuk membuat kata sandi baru.
        </p>

        {step === "request" ? (
          <form onSubmit={onRequest} className="mt-5 space-y-4">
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
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Mengirim…" : "Kirim kode reset"}
            </Button>
          </form>
        ) : (
          <form onSubmit={onReset} className="mt-5 space-y-4">
            {devHint ? (
              <p className="rounded-xl bg-cream-2 px-3 py-2.5 text-sm text-navy">
                {devHint}
              </p>
            ) : null}
            {error ? (
              <p className="rounded-xl bg-expense/10 px-3 py-2.5 text-sm text-expense">
                {error}
              </p>
            ) : null}
            <Field label="Kode verifikasi">
              <input
                className={inputClass}
                inputMode="numeric"
                placeholder="6 digit kode"
                value={code}
                onChange={(e) => setCode(e.target.value)}
                required
              />
            </Field>
            <Field label="Kata sandi baru">
              <PasswordInput
                value={newPassword}
                onChange={setNewPassword}
                autoComplete="new-password"
                placeholder="Minimal 8 karakter"
                minLength={8}
                required
              />
            </Field>
            <Field label="Ulangi kata sandi baru">
              <PasswordInput
                value={confirmPassword}
                onChange={setConfirmPassword}
                autoComplete="new-password"
                placeholder="Ulangi kata sandi baru"
                minLength={8}
                required
              />
            </Field>
            <Button type="submit" disabled={busy} className="w-full">
              {busy ? "Menyimpan…" : "Simpan sandi baru"}
            </Button>
          </form>
        )}
      </Card>

      <p className="mt-6 text-center text-sm text-muted">
        Ingat kata sandi?{" "}
        <Link href="/masuk" className="font-semibold text-teal">
          Kembali masuk
        </Link>
      </p>
    </main>
  );
}
