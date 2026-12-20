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
    return () => {
      window.removeEventListener(ACTION_LOADING_EVENT, onLoading);
    };
  }, []);

  if (count === 0) return null;
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-navy/30"
      role="status"
      aria-live="polite"
      aria-label="Memproses"
    >
      <div className="flex items-center justify-center rounded-2xl bg-white p-5 shadow-card">
        <span className="h-8 w-8 animate-spin rounded-full border-[3px] border-cream-2 border-t-teal" />
      </div>
    </div>
  );
}
