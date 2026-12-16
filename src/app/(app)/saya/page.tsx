"use client";

import { Card } from "@/components/ui";
import { downloadExcel } from "@/lib/excel";
import { useFinance } from "@/lib/finance-context";
import Link from "next/link";

export default function SayaPage() {
  const { user, state, logout } = useFinance();
  const initial = (user?.name?.[0] ?? "K").toUpperCase();

  return (
    <div className="space-y-5">
      <header>
        <h1 className="text-xl font-semibold text-navy">Profil</h1>
      </header>

      <Card className="flex items-center gap-3.5 p-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-teal text-base font-semibold text-white">
          {initial}
        </div>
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
        <MenuLink
          href="/kebijakan-privasi"
          title="Kebijakan privasi"
          desc="Bagaimana data akunmu dijaga"
          icon={<DocIcon />}
        />
      </Card>

      <button
        type="button"
        onClick={() => logout()}
        className="flex h-12 w-full items-center justify-center rounded-full border border-expense/25 bg-expense/10 text-sm font-medium text-expense transition-colors active:bg-expense/20"
      >
        Keluar dari akun
      </button>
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
