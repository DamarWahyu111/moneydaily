"use client";

import { Card, Money, ScreenTitle } from "@/components/ui";
import { insight, monthTransactions } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { monthKey, todayISO } from "@/lib/ids";
import { useMemo, useState } from "react";

type Mode = "month" | "week";

function shiftDay(iso: string, delta: number) {
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d + delta);
  const yy = dt.getFullYear();
  const mm = String(dt.getMonth() + 1).padStart(2, "0");
  const dd = String(dt.getDate()).padStart(2, "0");
  return `${yy}-${mm}-${dd}`;
}

export default function LaporanPage() {
  const { state } = useFinance();
  const s = state!;
  const [mode, setMode] = useState<Mode>("month");
  const [month, setMonth] = useState(monthKey());
  const today = todayISO();

  const txs = useMemo(() => {
    if (mode === "month") return monthTransactions(s, month);
    const start = shiftDay(today, -6);
    return s.transactions.filter((tx) => tx.date >= start && tx.date <= today);
  }, [s, mode, month, today]);

  const { income, expense, leftover } = useMemo(() => {
    let inc = 0;
    let exp = 0;
    for (const tx of txs) {
      if (tx.type === "in") inc += tx.amount;
      if (tx.type === "out") exp += tx.amount;
    }
    return { income: inc, expense: exp, leftover: inc - exp };
  }, [txs]);

  const bars = useMemo(() => {
    if (mode === "week") {
      return Array.from({ length: 7 }, (_, idx) => {
        const day = shiftDay(today, idx - 6);
        let inc = 0;
        let exp = 0;
        for (const tx of txs) {
          if (tx.date !== day) continue;
          if (tx.type === "in") inc += tx.amount;
          if (tx.type === "out") exp += tx.amount;
        }
        return { label: day.slice(8), income: inc, expense: exp };
      });
    }
    const weeks = [
      { label: "Mg 1", income: 0, expense: 0 },
      { label: "Mg 2", income: 0, expense: 0 },
      { label: "Mg 3", income: 0, expense: 0 },
      { label: "Mg 4", income: 0, expense: 0 },
    ];
    for (const tx of txs) {
      const day = Number(tx.date.slice(8, 10)) || 1;
      const idx = Math.min(3, Math.floor((day - 1) / 7));
      if (tx.type === "in") weeks[idx].income += tx.amount;
      if (tx.type === "out") weeks[idx].expense += tx.amount;
    }
    return weeks;
  }, [mode, txs, today]);

  const barMax = Math.max(
    1,
    ...bars.flatMap((b) => [b.income, b.expense]),
  );

  const rows = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of txs) {
      if (tx.type !== "out" || !tx.categoryId) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return [...map.entries()]
      .map(([id, amount]) => ({
        name: s.categories.find((c) => c.id === id)?.name ?? "Lainnya",
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [txs, s.categories]);
  const max = rows[0]?.amount || 1;

  return (
    <div>
      <ScreenTitle title="Laporan" subtitle="Ringkasan, grafik, dan kategori" back />

      <div className="mb-4 grid grid-cols-2 rounded-full bg-cream-2 p-1">
        <button
          className={`h-10 rounded-full text-sm ${mode === "month" ? "bg-white font-medium" : "text-muted"}`}
          onClick={() => setMode("month")}
        >
          Bulanan
        </button>
        <button
          className={`h-10 rounded-full text-sm ${mode === "week" ? "bg-white font-medium" : "text-muted"}`}
          onClick={() => setMode("week")}
        >
          Mingguan (7 hari)
        </button>
      </div>

      {mode === "month" ? (
        <input
          type="month"
          className="mb-4 h-12 w-full rounded-xl border border-line bg-white px-3"
          value={month}
          onChange={(e) => setMonth(e.target.value)}
        />
      ) : null}

      <div className="grid grid-cols-3 gap-2">
        <Card>
          <p className="text-xs text-muted">Masuk</p>
          <Money value={income} tone="in" size="sm" />
        </Card>
        <Card>
          <p className="text-xs text-muted">Keluar</p>
          <Money value={expense} tone="out" size="sm" />
        </Card>
        <Card>
          <p className="text-xs text-muted">Sisa</p>
          <Money value={leftover} size="sm" />
        </Card>
      </div>

      <p className="mt-3 rounded-2xl bg-cream-2 px-4 py-3 text-sm text-navy">
        {insight(s)}
      </p>

      <Card className="mt-4">
        <div className="mb-3 flex items-center justify-between text-xs text-muted">
          <span>{mode === "month" ? "Arus kas per minggu" : "7 hari terakhir"}</span>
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
        <div
          className={`grid items-end gap-2 ${mode === "week" ? "grid-cols-7" : "grid-cols-4"}`}
        >
          {bars.map((b) => (
            <div key={b.label} className="flex flex-col items-center gap-1.5">
              <div className="flex h-24 w-full items-end justify-center gap-1">
                <div
                  className="w-2.5 rounded-t bg-income"
                  style={{
                    height: `${b.income > 0 ? Math.max(8, (b.income / barMax) * 100) : 0}%`,
                  }}
                />
                <div
                  className="w-2.5 rounded-t bg-expense"
                  style={{
                    height: `${b.expense > 0 ? Math.max(8, (b.expense / barMax) * 100) : 0}%`,
                  }}
                />
              </div>
              <span className="text-[11px] text-muted">{b.label}</span>
            </div>
          ))}
        </div>
      </Card>

      <h2 className="mt-5 mb-2 text-sm font-medium text-muted">
        Pengeluaran per kategori
      </h2>
      <div className="space-y-3">
        {rows.length === 0 ? (
          <Card>Belum ada pengeluaran di periode ini.</Card>
        ) : (
          rows.map((r) => (
            <div key={r.name}>
              <div className="mb-1 flex justify-between text-sm">
                <span>{r.name}</span>
                <Money value={r.amount} size="sm" />
              </div>
              <div className="h-2 overflow-hidden rounded-full bg-cream-2">
                <div
                  className="h-full rounded-full bg-teal"
                  style={{ width: `${(r.amount / max) * 100}%` }}
                />
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
