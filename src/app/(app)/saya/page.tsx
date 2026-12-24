"use client";

import { updateProfileAvatarAction } from "@/actions/auth";
import { AvatarCropDialog } from "@/components/avatar-crop-dialog";
import { ProfileAvatar } from "@/components/profile-avatar";
import { setActionLoading } from "@/lib/action-loading";
import { Card } from "@/components/ui";
import { PrivacyPolicyDialog } from "@/components/privacy-policy-dialog";
import { downloadExcel } from "@/lib/excel";
import { useFinance } from "@/lib/finance-context";
import Link from "next/link";
import { useRef, useState } from "react";

export default function SayaPage() {
  const { user, state, logout, apply } = useFinance();
  const [privacyOpen, setPrivacyOpen] = useState(false);
  const [avatarError, setAvatarError] = useState("");
  const [avatarToCrop, setAvatarToCrop] = useState<string | null>(null);
  const avatarInputRef = useRef<HTMLInputElement>(null);

  function chooseAvatar() {
    avatarInputRef.current?.click();
  }

  function onAvatarChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    setAvatarError("");
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
      setAvatarError("Pilih foto JPG, PNG, atau WebP.");
      return;
    }
    if (file.size > 1_500_000) {
      setAvatarError("Ukuran foto maksimal 1,5 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => setAvatarError("Foto tidak dapat dibaca. Coba pilih file lain.");
    reader.onload = () => {
      if (typeof reader.result !== "string") return;
      setAvatarToCrop(reader.result);
    };
    reader.readAsDataURL(file);
  }

  async function saveCroppedAvatar(imageData: string) {
    setAvatarToCrop(null);
    setActionLoading(true);
    try {
      const result = await updateProfileAvatarAction(imageData);
      if (!apply(result)) setAvatarError(result.ok ? "" : result.error);
    } catch {
      setAvatarError("Foto belum dapat disimpan. Coba lagi.");
    } finally {
      setActionLoading(false);
    }
  }

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold text-navy">Profil</h1>
      </header>

      <Card className="flex items-center gap-3.5 p-4">
        <input ref={avatarInputRef} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={onAvatarChange} />
        <button type="button" onClick={chooseAvatar} className="shrink-0 rounded-full outline-none focus-visible:ring-2 focus-visible:ring-teal focus-visible:ring-offset-2" aria-label="Ganti foto profil">
          <ProfileAvatar name={user?.name} avatarData={user?.avatarData} editable />
        </button>
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2">
            <p className="truncate font-semibold text-navy">
              {user?.name ?? "Pengguna"}
            </p>
            <span
              className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-medium ${
                user?.emailVerified
                  ? "bg-income/10 text-income"
                  : "bg-cream-2 text-muted"
              }`}
            >
              {user?.emailVerified ? "Terverifikasi" : "Belum verifikasi"}
            </span>
          </div>
          <p className="truncate text-xs text-muted">{user?.email}</p>
          <button type="button" onClick={chooseAvatar} className="mt-1 text-xs font-medium text-teal">Ganti foto profil</button>
          {avatarError ? <p className="mt-1 text-xs text-expense">{avatarError}</p> : null}
        </div>
      </Card>

      <Card className="divide-y divide-line p-0">
        <MenuLink
          href="/saya/akun"
          title="Akun & keamanan"
          desc="Ubah nama, verifikasi Gmail, ganti sandi"
          icon={<ShieldIcon />}
        />
        <MenuLink
          href="/laporan"
          title="Laporan keuangan"
          desc="Ringkasan mingguan, bulanan & grafik"
          icon={<ChartIcon />}
        />
        <MenuLink
          href="/saya/panduan"
          title="Panduan Pemakaian Aplikasi"
          desc="Mulai mencatat dan mengenal semua fitur"
          icon={<BookIcon />}
        />
        <button
          type="button"
          className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-cream-2"
          onClick={() => {
            if (
              state!.transactions.length > 500 &&
              !confirm(`Export ${state!.transactions.length} transaksi ke Excel?`)
            ) {
              return;
            }
            downloadExcel(state!);
          }}
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-teal">
            <DownloadIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-navy">Export Excel</p>
            <p className="text-xs text-muted">
              Unduh semua transaksi & ringkasan saldo
            </p>
          </div>
          <ChevronIcon />
        </button>
        <button
          type="button"
          onClick={() => setPrivacyOpen(true)}
          className="flex w-full items-center gap-3.5 px-4 py-3.5 text-left transition-colors active:bg-cream-2"
        >
          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-teal">
            <DocIcon />
          </span>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-medium text-navy">Kebijakan privasi</p>
            <p className="text-xs text-muted">Bagaimana data akunmu dijaga</p>
          </div>
          <ChevronIcon />
        </button>
      </Card>

      <button
        type="button"
        onClick={() => logout()}
        className="flex h-12 w-full items-center justify-center rounded-full border border-expense/25 bg-expense/10 text-sm font-medium text-expense transition-colors active:bg-expense/20"
      >
        Keluar dari akun
      </button>
      <PrivacyPolicyDialog open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
      {avatarToCrop ? <AvatarCropDialog imageData={avatarToCrop} onCancel={() => setAvatarToCrop(null)} onConfirm={saveCroppedAvatar} /> : null}
    </div>
  );
}

function MenuLink({
  href,
  title,
  desc,
  icon,
}: {
  href: string;
  title: string;
  desc: string;
  icon: React.ReactNode;
}) {
  return (
    <Link
      href={href}
      className="flex items-center gap-3.5 px-4 py-3.5 transition-colors active:bg-cream-2"
    >
      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-cream text-teal">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-medium text-navy">{title}</p>
        <p className="text-xs text-muted">{desc}</p>
      </div>
      <ChevronIcon />
    </Link>
  );
}

function ChevronIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      className="shrink-0 text-muted"
      aria-hidden
    >
      <path
        d="M9 6l6 6-6 6"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ShieldIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 3l7 3v5c0 4.5-3 8.2-7 10-4-1.8-7-5.5-7-10V6l7-3Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ChartIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M5 19V11M12 19V6M19 19v-8"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M12 4v11m0 0l-4-4m4 4l4-4M5 19h14"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function DocIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path
        d="M7 3h7l5 5v13H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinejoin="round"
      />
      <path d="M14 3v5h5" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}

function BookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H11v17H6.5A2.5 2.5 0 0 0 4 22V5.5ZM20 5.5A2.5 2.5 0 0 0 17.5 3H13v17h4.5A2.5 2.5 0 0 1 20 22V5.5Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
    </svg>
  );
}
