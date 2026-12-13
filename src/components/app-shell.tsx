"use client";

import { BottomNav } from "@/components/bottom-nav";
import { useFinance } from "@/lib/finance-context";

export function AppShell({ children }: { children: React.ReactNode }) {
  const { loading, error, state } = useFinance();

  if (loading || !state) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted">Menyiapkan kas harian…</p>
      </div>
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] px-4 pb-28 pt-6">
      {error ? (
        <p className="mb-3 rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense">
          {error}
        </p>
      ) : null}
      {children}
      <BottomNav />
    </div>
  );
}
