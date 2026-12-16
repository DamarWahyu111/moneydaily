"use client";

import { Card, Money, ScreenTitle } from "@/components/ui";
import {
  accountBalance,
  insight,
  monthSummary,
  sortTransactions,
  todaySummary,
  totalBalance,
} from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import Link from "next/link";

export default function BerandaPage() {
  const { state, user } = useFinance();
  const s = state!;
  const { income, expense, leftover } = monthSummary(s);
  const today = todaySummary(s);
  const recent = sortTransactions(s.transactions).slice(0, 3);

  return (
    <div>
      <ScreenTitle
        title={`Halo, ${user?.name.split(" ")[0] ?? ""}`}
        subtitle="Sisa bulan ini"
      />
      <Card className="bg-navy text-white">
        <p className="text-sm text-white/70">Saldo semua rekening</p>
        <div className="mt-1 text-[32px] font-semibold leading-10 tabular-nums">
          {new Intl.NumberFormat("id-ID", {
            style: "currency",
            currency: "IDR",
            maximumFractionDigits: 0,
          }).format(totalBalance(s))}
        </div>
        <div className="mt-4 grid grid-cols-3 gap-2 text-center text-sm">
          <div>
            <p className="text-white/60">Masuk</p>
            <p className="mt-1 font-medium tabular-nums text-[#9BE7C4]">
              {compact(income)}
            </p>
          </div>
          <div>
            <p className="text-white/60">Keluar</p>
            <p className="mt-1 font-medium tabular-nums text-[#FFB4AB]">
              {compact(expense)}
            </p>
          </div>
          <div>
            <p className="text-white/60">Sisa</p>
            <p className="mt-1 font-medium tabular-nums">{compact(leftover)}</p>
          </div>
        </div>
        <div className="mt-3 flex items-center justify-between border-t border-white/10 pt-2.5 text-xs text-white/75">
          <span>Hari ini</span>
          <span className="tabular-nums">
            +{compact(today.income)} / -{compact(today.expense)}
          </span>
        </div>
      </Card>

      <p className="mt-4 rounded-2xl bg-cream-2 px-4 py-3 text-sm text-navy">
        {insight(s)}
      </p>

      <div className="mt-4 grid grid-cols-3 gap-2">
        {s.accounts.map((a) => (
          <Card key={a.id} className="px-3 py-3">
            <p className="truncate text-xs text-muted">{a.name}</p>
            <p className="mt-1 text-sm font-semibold tabular-nums">
              {compact(accountBalance(s, a.id))}
            </p>
          </Card>
        ))}
      </div>

      <div className="mt-6 flex items-center justify-between">
        <h2 className="font-medium">Baru saja</h2>
        <Link href="/riwayat" className="text-sm text-teal">
          Lihat semua
        </Link>
      </div>
      <div className="mt-2 space-y-2">
        {recent.length === 0 ? (
          <Card>
            <p>Belum ada transaksi. Catat yang pertama?</p>
            <Link href="/catat" className="mt-2 inline-block text-sm text-teal">
              Catat sekarang
            </Link>
          </Card>
        ) : (
          recent.map((tx) => {
            const cat =
              s.categories.find((c) => c.id === tx.categoryId)?.name ||
              (tx.type.startsWith("transfer") ? "Pindah rekening" : "Tanpa kategori");
            const out = tx.type === "out" || tx.type === "transfer-out";
            return (
              <Card key={tx.id} className="flex items-center justify-between">
                <div>
                  <p className="font-medium">{tx.note || cat}</p>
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

      <div className="mt-6 grid grid-cols-2 gap-2">
        <Link href="/laporan" className="rounded-2xl bg-white p-4 shadow-card">
          <p className="font-medium">Laporan</p>
          <p className="text-sm text-muted">Grafik bulan ini</p>
        </Link>
        <Link href="/catat/scan" className="rounded-2xl bg-white p-4 shadow-card">
          <div className="flex items-center justify-between gap-2">
            <p className="font-medium">Scan struk</p>
            <span className="rounded-full bg-cream-2 px-2 py-0.5 text-[10px] font-medium text-muted">
              Coming soon
            </span>
          </div>
          <p className="text-sm text-muted">Foto lalu cek</p>
        </Link>
      </div>
    </div>
  );
}

function compact(n: number) {
  return new Intl.NumberFormat("id-ID", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(n);
}
