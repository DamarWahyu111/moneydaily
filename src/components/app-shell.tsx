"use client";

import { BottomNav } from "@/components/bottom-nav";
import { PinLockGate } from "@/components/pin-lock-gate";
import { useFinance } from "@/lib/finance-context";
import { isAppUnlocked, lockAppNow } from "@/lib/pin-lock";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

export function AppShell({ children }: { children: React.ReactNode }) {
  const {
    loading,
    error,
    state,
    user,
    undoInfo,
    pendingCount,
    undoLast,
    dismissUndo,
    refresh,
    logout,
  } = useFinance();
  const [unlockedTick, setUnlockedTick] = useState(0);
  const pinReady = useSyncExternalStore(
    () => () => {},
    () => true,
    () => false,
  );
  const [pull, setPull] = useState(0);
  const [refreshState, setRefreshState] = useState<"idle" | "loading" | "done">("idle");
  const touchStart = useRef<number | null>(null);
  const threshold = 72;

  useEffect(() => {
    if (!user?.id) return;
    const lockOnExit = () => lockAppNow(user.id);
    // sessionStorage survives a browser refresh. Clear only the temporary
    // unlock marker whenever this document is left, so a reload asks again.
    window.addEventListener("pagehide", lockOnExit);
    window.addEventListener("beforeunload", lockOnExit);
    return () => {
      window.removeEventListener("pagehide", lockOnExit);
      window.removeEventListener("beforeunload", lockOnExit);
    };
  }, [user?.id]);

  function onTouchStart(event: React.TouchEvent) {
    if (window.scrollY <= 0 && refreshState === "idle") {
      touchStart.current = event.touches[0]?.clientY ?? null;
    }
  }

  function onTouchMove(event: React.TouchEvent) {
    if (touchStart.current === null || refreshState !== "idle") return;
    const distance = Math.max(0, (event.touches[0]?.clientY ?? 0) - touchStart.current);
    if (distance > 0) event.preventDefault();
    setPull(Math.min(threshold + 24, distance * 0.45));
  }

  async function onTouchEnd() {
    const shouldRefresh = pull >= threshold;
    touchStart.current = null;
    setPull(0);
    if (!shouldRefresh || refreshState !== "idle") return;
    setRefreshState("loading");
    try {
      await refresh();
      setRefreshState("done");
      window.setTimeout(() => setRefreshState("idle"), 650);
    } catch {
      setRefreshState("idle");
    }
  }

  if (loading || !state || !pinReady) {
    return (
      <div className="flex min-h-dvh items-center justify-center">
        <p className="text-sm text-muted">Menyiapkan kas harian…</p>
      </div>
    );
  }

  void unlockedTick;
  if (user?.id && !isAppUnlocked(user.id)) {
    return (
      <PinLockGate
        userId={user.id}
        userName={user.name}
        onUnlock={() => setUnlockedTick((t) => t + 1)}
        onLogout={logout}
      />
    );
  }

  return (
    <div className="mx-auto min-h-dvh w-full max-w-[430px] px-4 pb-28 pt-6" onTouchStart={onTouchStart} onTouchMove={onTouchMove} onTouchEnd={onTouchEnd} onTouchCancel={onTouchEnd}>
      <div className={`pull-feedback ${refreshState !== "idle" || pull > 0 ? "is-visible" : ""}`} style={{ transform: `translate(-50%, ${refreshState === "idle" ? pull - 54 : 12}px)` }} aria-live="polite">
        {refreshState === "done" ? <CheckIcon /> : <span className="action-dots" aria-hidden><i /><i /></span>}
      </div>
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

function CheckIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden><path d="m6 12 4 4 8-8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
