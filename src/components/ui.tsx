"use client";

import { formatRp } from "@/lib/money";
import { setActionLoading } from "@/lib/action-loading";
import { useRouter } from "next/navigation";
import { useState } from "react";

export function Money({
  value,
  tone = "navy",
  size = "md",
}: {
  value: number;
  tone?: "navy" | "in" | "out" | "muted";
  size?: "sm" | "md" | "lg" | "xl";
}) {
  const sizes = {
    sm: "text-sm",
    md: "text-base",
    lg: "text-2xl",
    xl: "text-[32px] leading-10",
  };
  const tones = {
    navy: "text-navy",
    in: "text-income",
    out: "text-expense",
    muted: "text-muted",
  };
  return (
    <span className={`shrink-0 whitespace-nowrap font-semibold tabular-nums ${sizes[size]} ${tones[tone]}`}>
      {formatRp(value)}
    </span>
  );
}

export function Card({
  children,
  className = "",
}: {
  children: React.ReactNode;
  className?: string;
}) {
  const hasBg = /\bbg-/.test(className);
  return (
    <div
      className={`rounded-2xl p-4 shadow-card ${hasBg ? "" : "bg-white"} ${className}`}
    >
      {children}
    </div>
  );
}

export function Button({
  children,
  onClick,
  type = "button",
  variant = "primary",
  disabled,
  className = "",
}: {
  children: React.ReactNode;
  onClick?: () => void | Promise<unknown>;
  type?: "button" | "submit";
  variant?: "primary" | "ghost" | "danger" | "soft";
  disabled?: boolean;
  className?: string;
}) {
  const [pending, setPending] = useState(false);
  const styles = {
    primary: "bg-brown text-white",
    ghost: "bg-transparent text-navy",
    danger: "bg-expense text-white",
    soft: "bg-cream-2 text-navy",
  };
  async function handleClick() {
    if (!onClick || pending) return;
    const result = onClick();
    if (!(result instanceof Promise)) return;
    setPending(true);
    setActionLoading(true);
    try {
      await result;
    } finally {
      setPending(false);
      setActionLoading(false);
    }
  }

  return (
    <button
      type={type}
      onClick={() => void handleClick()}
      disabled={disabled || pending}
      aria-busy={pending}
      className={`inline-flex h-12 items-center justify-center rounded-full px-5 text-sm font-medium disabled:opacity-50 ${styles[variant]} ${className}`}
    >
      {children}
    </button>
  );
}

export function Field({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-sm text-muted">{label}</span>
      {children}
    </label>
  );
}

export const inputClass =
  "h-12 w-full rounded-xl border border-line bg-white px-3 text-navy outline-none focus:border-teal";

export function EmptyState({
  title,
  action,
}: {
  title: string;
  action?: React.ReactNode;
}) {
  return (
    <Card className="text-center">
      <p className="text-navy">{title}</p>
      {action ? <div className="mt-3">{action}</div> : null}
    </Card>
  );
}

export function Progress({ value }: { value: number }) {
  const pct = Math.max(0, Math.min(100, value));
  const tone = pct >= 100 ? "bg-expense" : pct >= 80 ? "bg-amber" : "bg-teal";
  return (
    <div className="h-2 overflow-hidden rounded-full bg-cream-2">
      <div className={`h-full ${tone}`} style={{ width: `${pct}%` }} />
    </div>
  );
}

export function ScreenTitle({
  title,
  subtitle,
  back = false,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
}) {
  const router = useRouter();
  return (
    <header className="mb-4 flex items-start gap-3">
      {back ? (
        <button
          type="button"
          onClick={() => router.back()}
          aria-label="Kembali"
          className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-line bg-white text-navy shadow-card transition-colors active:bg-cream-2"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden>
            <path
              d="M15 6l-6 6 6 6"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </button>
      ) : null}
      <div className="min-w-0">
        <h1 className="text-xl font-semibold text-navy">{title}</h1>
        {subtitle ? <p className="mt-0.5 text-sm text-muted">{subtitle}</p> : null}
      </div>
    </header>
  );
}
