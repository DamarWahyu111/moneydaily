"use client";

import { ACTION_LOADING_EVENT } from "@/lib/action-loading";
import { useEffect, useState } from "react";

export function ActionLoadingIndicator() {
  const [count, setCount] = useState(0);

  useEffect(() => {
    const onLoading = (event: Event) => {
      const active = (event as CustomEvent<{ active: boolean }>).detail.active;
      setCount((current) => Math.max(0, current + (active ? 1 : -1)));
    };
    window.addEventListener(ACTION_LOADING_EVENT, onLoading);
    return () => window.removeEventListener(ACTION_LOADING_EVENT, onLoading);
  }, []);

  if (count === 0) return null;
  return <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy/15 px-5" role="status" aria-live="polite"><div className="flex items-center gap-3 rounded-2xl bg-white px-5 py-4 text-sm font-medium text-navy shadow-2xl"><span className="h-5 w-5 animate-spin rounded-full border-2 border-brown border-t-transparent" aria-hidden /><span>Memproses perubahan…</span></div></div>;
}
