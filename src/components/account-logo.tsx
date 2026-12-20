"use client";

import { accountInitial, accountLogoUrl } from "@/lib/account-options";
import type { AccountType } from "@/lib/types";
import { useState } from "react";

export function AccountLogo({ name, type, size = "md" }: { name: string; type: AccountType; size?: "sm" | "md" }) {
  const [failed, setFailed] = useState(false);
  const src = accountLogoUrl(name);

  return <span className={`account-logo ${type} ${size}`} aria-label={`${name} logo`}>
    {type === "cash" ? <CashIcon /> : src && !failed ? (
      // Provider icons are dynamic external favicons, so Next image optimization cannot safely preconfigure every source.
      // eslint-disable-next-line @next/next/no-img-element
      <img src={src} alt="" onError={() => setFailed(true)} />
    ) : accountInitial(name)}
  </span>;
}

function CashIcon() {
  return (
    <svg width="25" height="25" viewBox="0 0 24 24" fill="none" aria-hidden>
      <rect x="3" y="6" width="18" height="12" rx="2.5" stroke="currentColor" strokeWidth="1.8" />
      <circle cx="12" cy="12" r="2.35" stroke="currentColor" strokeWidth="1.8" />
      <path d="M6.5 9h.01M17.5 15h.01" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  );
}
