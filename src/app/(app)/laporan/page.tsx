"use client";

import { Card, Money, ScreenTitle } from "@/components/ui";
import { monthSummary, monthTransactions } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { monthKey } from "@/lib/ids";
import { useMemo, useState } from "react";

export default function LaporanPage() {
  const { state } = useFinance();
  const s = state!;
  const [month, setMonth] = useState(monthKey());
  const { income, expense, leftover } = monthSummary(s, month);
  const rows = useMemo(() => {
    const map = new Map<string, number>();
    for (const tx of monthTransactions(s, month)) {
      if (tx.type !== "out" || !tx.categoryId) continue;
      map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
    }
    return [...map.entries()]
      .map(([id, amount]) => ({
        name: s.categories.find((c) => c.id === id)?.name ?? "Lainnya",
        amount,
      }))
      .sort((a, b) => b.amount - a.amount);
  }, [s, month]);
  const max = rows[0]?.amount || 1;

  return (
    <div>
      <ScreenTitle title="Laporan" subtitle="Ringkasan dan grafik kategori" />
      <input
        type="month"
        className="mb-4 h-12 w-full rounded-xl border border-line bg-white px-3"
        value={month}
        onChange={(e) => setMonth(e.target.value)}
      />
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
      <div className="mt-4 space-y-3">
        {rows.length === 0 ? (
          <Card>Belum ada pengeluaran di bulan ini.</Card>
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
