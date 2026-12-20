"use client";

import { Card } from "@/components/ui";
import type { AppState } from "@/lib/types";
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

export function OnboardingAndReminder({
  state,
  todayIncome,
  todayExpense,
  todayDate,
}: {
  state: AppState;
  todayIncome: number;
  todayExpense: number;
  todayDate: string;
}) {
  const [hidden, setHidden] = useState(() => {
    if (typeof window === "undefined") return false;
    return localStorage.getItem("kas_onboarding_done") === "1";
  });

  const reminderText = useMemo(() => {
    if (state.transactions.length === 0) return null;
    const soonLimit = shiftDay(todayDate, 3);
    const dueRec = state.recurring.find(
      (r) => r.active && r.nextDate >= todayDate && r.nextDate <= soonLimit,
    );
    if (dueRec) {
      return `Pengingat: "${dueRec.note || "Transaksi berulang"}" jatuh tempo ${dueRec.nextDate}.`;
    }
    const openDebt = state.debts.find((d) => d.paid < d.total);
    if (openDebt) {
      return openDebt.kind === "payable"
        ? `Pengingat: masih ada hutang ke ${openDebt.name}.`
        : `Pengingat: masih ada piutang dari ${openDebt.name}.`;
    }
    if (todayIncome === 0 && todayExpense === 0) {
      return "Belum ada catatan hari ini. Sudah catat pengeluaranmu?";
    }
    return null;
  }, [
    state.transactions.length,
    state.recurring,
    state.debts,
    todayDate,
    todayIncome,
    todayExpense,
  ]);

  return (
    <>
      {state.transactions.length === 0 && !hidden ? (
        <Card className="space-y-3 border border-teal/20 bg-white p-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-xs font-medium text-teal">Mulai cepat</p>
              <h2 className="font-semibold text-navy">
                3 langkah siap pakai Kas Harian
              </h2>
            </div>
            <button
              type="button"
              className="text-xs text-muted"
              onClick={() => {
                setHidden(true);
                try {
                  localStorage.setItem("kas_onboarding_done", "1");
                } catch {}
              }}
            >
              Tutup
            </button>
          </div>
          <div className="space-y-2 text-xs">
            <Link
              href="/saya/rekening"
              className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-navy"
            >
              <span>1. Atur rekening &amp; saldo awal</span>
              <span className="font-medium text-teal">
                {state.accounts.length > 1 ? "✓" : "Atur →"}
              </span>
            </Link>
            <Link
              href="/catat"
              className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-navy"
            >
              <span>2. Catat transaksi pertama</span>
              <span className="font-medium text-teal">Catat →</span>
            </Link>
            <Link
              href="/anggaran"
              className="flex items-center justify-between rounded-xl bg-cream px-3 py-2.5 text-navy"
            >
              <span>3. Pasang anggaran bulanan</span>
              <span className="font-medium text-teal">
                {state.budgets.length > 0 ? "✓" : "Pasang →"}
              </span>
            </Link>
          </div>
        </Card>
      ) : null}

      {reminderText ? (
        <p className="rounded-2xl border border-amber/30 bg-amber/15 px-4 py-3 text-xs font-medium text-navy">
          {reminderText}
        </p>
      ) : null}
    </>
  );
}
