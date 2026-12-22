"use client";

import { registerAction } from "@/actions/auth";
import { PasswordInput } from "@/components/password-input";
import { PrivacyPolicyDialog } from "@/components/privacy-policy-dialog";
import { setActionLoading } from "@/lib/action-loading";
import { Button, Card, Field, inputClass } from "@/components/ui";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

const GMAIL_RE = /^[a-z0-9._%+-]+@gmail\.com$/;

export default function DaftarPage() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [privacyAccepted, setPrivacyAccepted] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const emailClean = email.trim().toLowerCase();
  const emailInvalid = emailClean.length > 0 && !GMAIL_RE.test(emailClean);
  const mismatch = confirmPassword.length > 0 && password !== confirmPassword;

  const rules = [
    { label: "Minimal 8 karakter", ok: password.length >= 8 },
    { label: "Huruf besar (A-Z)", ok: /[A-Z]/.test(password) },
    { label: "Huruf kecil (a-z)", ok: /[a-z]/.test(password) },
    { label: "Angka (0-9)", ok: /\d/.test(password) },
    { label: "Simbol (!@#$…)", ok: /[^A-Za-z0-9]/.test(password) },
  ];
  const passwordValid = rules.every((r) => r.ok);

  async function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!GMAIL_RE.test(emailClean)) {
      setError("Email harus menggunakan @gmail.com.");
      return;
    }
    if (!passwordValid) {
      setError("Kata sandi belum memenuhi semua syarat.");
      return;
    }
    if (password !== confirmPassword) {
      setError("Kata sandi dan ulangi kata sandi tidak sama.");
      return;
    }
    if (!privacyAccepted) {
      setError("Setujui kebijakan privasi untuk melanjutkan.");
      return;
    }
    setBusy(true);
    setActionLoading(true);
    const res = await registerAction({
      name,
      email: emailClean,
      password,
      confirmPassword,
      privacyAccepted,
    });
    setBusy(false);
    setActionLoading(false);
    if (!res.ok) {
      setError(res.error);
      return;
    }
    router.replace("/masuk");
  }

  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <div className="mb-6 flex items-center gap-3">
        <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-teal text-white shadow-card">
          <WalletBadgeIcon />
        </div>
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-teal">
            Kas Harian
          </p>
          <h1 className="text-2xl font-semibold text-navy">Buat akun baru</h1>
        </div>
      </div>

      <Card className="p-5">
        <p className="text-sm text-muted">
          Daftar dengan akun Gmail untuk menyimpan data keuanganmu secara aman.
        </p>
        <p className="mt-2 rounded-xl bg-cream-2 px-3 py-2 text-xs leading-5 text-muted">
          Pendaftaran dan masuk memakai nomor HP akan tersedia setelah verifikasi SMS diaktifkan.
        </p>

        <form onSubmit={onSubmit} className="mt-5 space-y-4">
          {error ? (
            <p className="rounded-xl bg-expense/10 px-3 py-2.5 text-sm text-expense">
              {error}
            </p>
          ) : null}

          <Field label="Nama lengkap">
            <input
              className={inputClass}
              autoComplete="name"
              placeholder="Nama lengkap"
              value={name}
              onChange={(e) => setName(e.target.value)}
              minLength={2}
              required
            />
          </Field>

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
            {emailInvalid ? (
              <p className="text-xs text-expense">Gunakan email @gmail.com</p>
            ) : null}
          </Field>

          <Field label="Kata sandi">
            <PasswordInput
              value={password}
              onChange={setPassword}
              autoComplete="new-password"
              placeholder="Minimal 8 karakter"
              minLength={8}
              required
            />
            {password.length > 0 ? (
              <ul className="mt-2 grid grid-cols-2 gap-x-3 gap-y-1 text-xs">
                {rules.map((r) => (
                  <li
                    key={r.label}
                    className={`flex items-center gap-1.5 ${
                      r.ok ? "text-income" : "text-muted"
                    }`}
                  >
                    <span aria-hidden>{r.ok ? "✓" : "○"}</span>
                    <span>{r.label}</span>
                  </li>
                ))}
              </ul>
            ) : null}
          </Field>

          <Field label="Ulangi kata sandi">
            <PasswordInput
              value={confirmPassword}
              onChange={setConfirmPassword}
              autoComplete="new-password"
              placeholder="Ulangi kata sandi"
              minLength={8}
              required
            />
            {mismatch ? (
              <p className="text-xs text-expense">Kata sandi belum sama</p>
            ) : null}
          </Field>

          <label className="flex items-start gap-2.5 pt-1 text-xs text-muted">
            <input
              type="checkbox"
              className="mt-0.5 h-4 w-4 accent-teal"
              checked={privacyAccepted}
              onChange={(e) => setPrivacyAccepted(e.target.checked)}
              required
            />
            <span>Saya menyetujui <button type="button" onClick={() => setPrivacyOpen(true)} className="font-semibold text-teal underline underline-offset-2">Kebijakan Privasi</button> dan penyimpanan data akun & transaksi untuk keperluan aplikasi Kas Harian.</span>
          </label>

          <Button type="submit" disabled={busy} className="mt-2 w-full">Buat akun</Button>
        </form>
      </Card>

      <p className="mt-6 text-center text-sm text-muted">
        Sudah punya akun?{" "}
        <Link href="/masuk" className="font-semibold text-teal">
          Masuk
        </Link>
      </p>
      <PrivacyPolicyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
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
