"use client";

import { ACTION_LOADING_EVENT } from "@/lib/action-loading";
import { useEffect, useRef, useState } from "react";

export function ActionLoadingIndicator() {
  const [count, setCount] = useState(0);
  const [completed, setCompleted] = useState(false);
  const hideTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const onLoading = (event: Event) => {
      const active = (event as CustomEvent<{ active: boolean }>).detail.active;
      if (hideTimer.current) clearTimeout(hideTimer.current);
      setCount((current) => {
        const next = Math.max(0, current + (active ? 1 : -1));
        if (active) setCompleted(false);
        if (!active && current > 0 && next === 0) {
          setCompleted(true);
          hideTimer.current = setTimeout(() => setCompleted(false), 700);
        }
        return next;
      });
    };
    window.addEventListener(ACTION_LOADING_EVENT, onLoading);
    return () => {
      window.removeEventListener(ACTION_LOADING_EVENT, onLoading);
      if (hideTimer.current) clearTimeout(hideTimer.current);
    };
  }, []);

  if (count === 0 && !completed) return null;
  return <div className="action-feedback" role="status" aria-live="polite">
    {completed ? <CheckIcon /> : <span className="action-dots" aria-hidden><i /><i /></span>}
  </div>;
}

export function CheckIcon() {
  return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden><path d="m6 12 4 4 8-8" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" /></svg>;
}
