"use client";

import { BottomNav } from "@/components/bottom-nav";
import { useFinance } from "@/lib/finance-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, error, state, undoInfo, pendingCount, undoLast, dismissUndo } =
    useFinance();

  if (loading || !state) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted">Menyiapkan kas harian…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] px-4 pb-28 pt-6">
      {pendingCount > 0 ? (
        <p className="mb-3 rounded-xl bg-amber/20 px-3 py-2 text-xs text-navy">
          {pendingCount} catatan menunggu sinyal · akan dikirim otomatis
        </p>
      ) : null}
      {error ? (
        <p className="mb-3 rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense">
          {error}
        </p>
      ) : null}
      {children}
      {undoInfo ? (
        <div className="fixed bottom-24 left-1/2 z-30 flex w-[calc(100%-2rem)] max-w-[398px] -translate-x-1/2 items-center justify-between rounded-2xl bg-navy px-4 py-3 text-sm text-white shadow-card animate-[fadeIn_160ms_ease-out]">
          <span>{undoInfo.label}</span>
          <div className="flex items-center gap-3">
            <button
              onClick={() => void undoLast()}
              className="font-semibold text-amber"
            >
              Urungkan
            </button>
            <button
              onClick={dismissUndo}
              className="text-xs text-white/60"
              aria-label="Tutup"
            >
              ✕
            </button>
          </div>
        </div>
      ) : null}
      <BottomNav />
    </div>
  );
}
