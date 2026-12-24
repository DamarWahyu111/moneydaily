"use client";

import { Card, Money } from "@/components/ui";
import { AccountLogo } from "@/components/account-logo";
import { OnboardingAndReminder } from "@/components/onboarding-reminder";
import { NotificationBell } from "@/components/notification-bell";
import { ProfileAvatar } from "@/components/profile-avatar";
import {
  accountBalance,
  insight,
  monthSummary,
  sortTransactions,
  todaySummary,
  totalBalance,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { formatRp } from "@/lib/money";
import type { AccountType } from "@/lib/types";
import Link from "next/link";
import { useMemo, useState } from "react";

function shiftDay(iso: string, delta: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export default function BerandaPage() {
  const { state, user } = useFinance();
  const s = state!;
  const { income, expense, leftover } = monthSummary(s);
  const today = todaySummary(s);
  const recent = sortTransactions(s.transactions).slice(0, 5);
  const todayDate = todayISO();
  const [openAccountType, setOpenAccountType] = useState<AccountType | null>(null);

  const accountGroups = useMemo(() => (
    (["cash", "bank", "ewallet"] as const).map((type) => {
      const accounts = s.accounts.filter((account) => account.type === type);
      return {
        type,
        label: accountTypeLabel(type),
        accounts,
        balance: accounts.reduce((sum, account) => sum + accountBalance(s, account.id), 0),
      };
    })
  ), [s]);
  const openGroup = accountGroups.find((group) => group.type === openAccountType);

  const weekBars = useMemo(() => {
    return Array.from({ length: 7 }, (_, idx) => {
      const day = shiftDay(todayDate, idx - 6);
      let inc = 0;
      let exp = 0;
      for (const tx of s.transactions) {
        if (tx.date !== day) continue;
        if (tx.type === "in") inc += tx.amount;
        if (tx.type === "out") exp += tx.amount;
      }
      return { label: day.slice(8), income: inc, expense: exp };
    });
  }, [s.transactions, todayDate]);

  const barMax = Math.max(
    1,
    ...weekBars.flatMap((b) => [b.income, b.expense]),
  );

  const monthLabel = new Date().toLocaleDateString("id-ID", {
    month: "long",
    year: "numeric",
  });

  return (
    <div className="space-y-5">
      <header className="flex items-center justify-between">
        <div>
          <p className="text-xs font-medium text-muted">{monthLabel}</p>
          <h1 className="text-xl font-semibold text-navy">
            Halo, {user?.name.split(" ")[0] ?? "Teman"}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <NotificationBell />
          <Link
            href="/saya"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full shadow-card"
            aria-label="Profil"
          >
            <ProfileAvatar name={user?.name} avatarData={user?.avatarData} size="sm" />
          </Link>
        </div>
      </header>

      <Card className="bg-navy p-5 text-white">
        <p className="text-xs text-white/70">Saldo semua rekening</p>
        <div className="mt-1 text-[32px] font-semibold leading-10 tabular-nums">
          {formatRp(totalBalance(s))}
        </div>

        <div className="mt-4 grid grid-cols-3 gap-2 rounded-xl bg-white/8 px-3 py-2.5 text-center text-xs">
          <div>
            <p className="text-white/60">Masuk</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#6EE7B7]">
              {compact(income)}
            </p>
          </div>
          <div className="border-x border-white/10">
            <p className="text-white/60">Keluar</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-[#FCA5A5]">
              {compact(expense)}
            </p>
          </div>
          <div>
            <p className="text-white/60">Sisa</p>
            <p className="mt-0.5 text-sm font-semibold tabular-nums text-white">
              {compact(leftover)}
            </p>
          </div>
        </div>

        <div className="mt-3 flex items-center justify-between text-xs text-white/75">
          <span>Hari ini</span>
          <span className="tabular-nums">
            +{compact(today.income)} / -{compact(today.expense)}
          </span>
        </div>
      </Card>

      {s.transactions.length > 0 ? (
        <p className="rounded-2xl bg-cream-2 px-4 py-3 text-sm text-navy">
          {insight(s)}
        </p>
      ) : null}

      <OnboardingAndReminder state={s} todayIncome={today.income} todayExpense={today.expense} todayDate={todayDate} />
      <section>
        <div className="mb-2 flex items-center justify-between">
          <div>
            <h2 className="text-sm font-medium text-muted">Rekening</h2>
            <p className="mt-0.5 text-[11px] text-muted">Ketuk kartu untuk melihat rinciannya</p>
          </div>
          <Link href="/saya/rekening" className="text-xs font-medium text-teal">
            Kelola
          </Link>
        </div>
        <div className="grid grid-cols-3 gap-2">
          {accountGroups.map((group) => {
            const active = openAccountType === group.type;
            return (
              <button
                key={group.type}
                type="button"
                aria-expanded={active}
                onClick={() => setOpenAccountType(active ? null : group.type)}
                className="text-left"
              >
                <Card className={`h-full px-3 py-3 transition-colors ${active ? "ring-1 ring-teal" : ""}`}>
                  <p className="flex items-center justify-between gap-1 truncate text-xs text-muted">
                    <span className="truncate">{group.label}</span>
                    <span className={`shrink-0 text-[11px] transition-transform ${active ? "rotate-180" : ""}`} aria-hidden>⌄</span>
                  </p>
                  <div
                    className="mt-1 w-full overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
                    style={{ touchAction: "pan-x" }}
                    title={formatRp(group.balance)}
                  >
                    <p className="w-max whitespace-nowrap text-[13px] font-semibold tabular-nums text-navy">
                      {formatRp(group.balance)}
                    </p>
                  </div>
                </Card>
              </button>
            );
          })}
        </div>
        {openGroup ? (
          <Card className="mt-2 border border-line/70 p-3">
            <div className="mb-2 flex items-center justify-between">
              <p className="text-xs font-semibold text-navy">Saldo aktif {openGroup.label}</p>
              <Link href="/saya/rekening" className="text-xs font-medium text-teal">Kelola</Link>
            </div>
            {openGroup.accounts.length ? (
              <div className="space-y-1.5">
                {openGroup.accounts.map((account) => (
                  <div key={account.id} className="flex items-center justify-between rounded-xl bg-cream-2 px-3 py-2">
                    <span className="flex min-w-0 items-center gap-2"><AccountLogo name={account.name} type={account.type} size="sm" /><span className="truncate text-xs font-medium text-navy">{account.name}</span></span>
                    <Money value={accountBalance(s, account.id)} size="sm" />
                  </div>
                ))}
              </div>
            ) : (
              <p className="py-2 text-xs leading-5 text-muted">Belum ada {openGroup.label.toLowerCase()} aktif. Tambahkan dari Kelola rekening.</p>
            )}
          </Card>
        ) : null}
      </section>

      <section>
        <h2 className="mb-2 text-sm font-medium text-muted">Menu fitur</h2>
        <Card className="p-3">
          <div className="grid grid-cols-4 gap-y-3 text-center">
            {quickMenus.map((m) => (
              <Link
                key={m.href}
                href={m.href}
                className="relative flex flex-col items-center gap-1.5 rounded-xl py-1.5 transition-colors active:bg-cream-2"
              >
                {m.soon ? (
                  <span className="absolute right-1.5 top-0.5 rounded-full bg-amber/25 px-1.5 py-0.5 text-[9px] font-medium text-navy">
                    Soon
                  </span>
                ) : null}
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-cream text-teal">
                  <m.icon />
                </span>
                <span className="text-[11px] font-medium text-navy">
                  {m.label}
                </span>
              </Link>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-2 flex items-center justify-between">
          <h2 className="text-sm font-medium text-muted">Arus kas 7 hari</h2>
          <Link href="/laporan" className="text-xs font-medium text-teal">
            Laporan lengkap
          </Link>
        </div>
        <Card>
          <div className="mb-3 flex items-center justify-between text-xs text-muted">
            <span>Harian</span>
            <span className="flex items-center gap-3">
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-income" />
                Masuk
              </span>
              <span className="flex items-center gap-1">
                <span className="inline-block h-2 w-2 rounded-full bg-expense" />
                Keluar
              </span>
            </span>
          </div>
          <div className="grid grid-cols-7 items-end gap-2">
            {weekBars.map((b) => (
              <div key={b.label} className="flex flex-col items-center gap-1.5">
                <div className="flex h-20 w-full items-end justify-center gap-1">
                  <div
                    className="w-2 rounded-t bg-income"
                    style={{
                      height: `${b.income > 0 ? Math.max(10, (b.income / barMax) * 100) : 4}%`,
                      opacity: b.income > 0 ? 1 : 0.15,
                    }}
                  />
                  <div
                    className="w-2 rounded-t bg-expense"
                    style={{
                      height: `${b.expense > 0 ? Math.max(10, (b.expense / barMax) * 100) : 4}%`,
                      opacity: b.expense > 0 ? 1 : 0.15,
                    }}
                  />
                </div>
                <span className="text-[11px] text-muted">{b.label}</span>
              </div>
            ))}
          </div>
        </Card>
      </section>

      <section>
        <div className="mb-2">
          <h2 className="text-sm font-medium text-muted">Baru saja</h2>
        </div>
        <div className="space-y-2">
          {recent.length === 0 ? (
            <Card className="py-5 text-center">
              <p className="text-sm text-navy">
                Belum ada transaksi. Catat yang pertama?
              </p>
              <Link
                href="/catat"
                className="mt-3 inline-flex h-10 items-center justify-center rounded-full bg-brown px-5 text-xs font-medium text-white"
              >
                Catat sekarang
              </Link>
            </Card>
          ) : (
            recent.map((tx) => {
              const cat =
                s.categories.find((c) => c.id === tx.categoryId)?.name ||
                (tx.type.startsWith("transfer")
                  ? "Pindah rekening"
                  : "Tanpa kategori");
              const out = tx.type === "out" || tx.type === "transfer-out";
              return (
                <Card key={tx.id} className="flex items-center justify-between">
                  <div className="min-w-0 flex-1 pr-3">
                    <p className="truncate font-medium text-navy">
                      {tx.note || cat}
                    </p>
                    <p className="text-xs text-muted">
                      {tx.date} · {cat}
                    </p>
                  </div>
                  <Money value={tx.amount} tone={out ? "out" : "in"} />
                </Card>
              );
            })
          )}
        </div>
        {recent.length > 0 ? (
          <Link
            href="/riwayat"
            className="mt-3 flex h-12 items-center justify-center rounded-xl border border-line bg-white text-sm font-semibold text-brown transition-colors active:bg-cream-2"
          >
            Lihat semua transaksi
          </Link>
        ) : null}
      </section>
    </div>
  );
}

const quickMenus = [
  { href: "/saya/rekening", label: "Rekening", icon: CardIcon },
  { href: "/saya/kategori", label: "Kategori", icon: TagIcon },
  { href: "/saya/hutang", label: "Hutang", icon: HandshakeIcon },
  { href: "/saya/tabungan", label: "Tabungan", icon: TargetIcon },
  { href: "/saya/langganan", label: "Berulang", icon: RepeatIcon },
  { href: "/laporan", label: "Laporan", icon: ChartIcon },
  { href: "/catat/scan", label: "Scan struk", icon: CameraIcon, soon: false },
];

function compact(n: number) {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}

function accountTypeLabel(type: AccountType) {
  if (type === "cash") return "Tunai";
  if (type === "bank") return "Bank";
  return "E-Wallet";
}

function CardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="5" width="18" height="14" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <path d="M3 10h18" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
function TagIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 7a3 3 0 0 1 3-3h5l8 8-6 6-8-8V7Z" stroke="currentColor" strokeWidth="1.8" strokeLinejoin="round" />
      <circle cx="8.5" cy="8.5" r="1.2" fill="currentColor" />
    </svg>
  );
}
function HandshakeIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M12 4v16M7 8h6.5a2.5 2.5 0 0 1 0 5H10a2.5 2.5 0 0 0 0 5h7" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
function TargetIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <circle cx="12" cy="12" r="8" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="4" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="1.2" fill="currentColor" />
    </svg>
  );
}
function RepeatIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M17 4l3 3-3 3M4 11V9a3 3 0 0 1 3-3h13M7 20l-3-3 3-3M20 13v2a3 3 0 0 1-3 3H4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}
function ChartIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M5 19V11M12 19V6M19 19v-8" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
    </svg>
  );
}
function CameraIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M4 8a2 2 0 0 1 2-2h2l1.5-2h5L16 6h2a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8Z" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12.5" r="3" stroke="currentColor" strokeWidth="1.8" />
    </svg>
  );
}
