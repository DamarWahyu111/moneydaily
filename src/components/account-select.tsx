"use client";

import { AccountLogo } from "@/components/account-logo";
import { isLegacyGenericAccount } from "@/lib/account-options";
import { accountBalance } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { formatRp } from "@/lib/money";
import type { Account, AccountType } from "@/lib/types";
import { useState } from "react";

const labels: Record<AccountType, string> = {
  cash: "Tunai",
  bank: "Bank",
  ewallet: "E-Wallet",
};

export function AccountSelect({
  accounts,
  value,
  onChange,
  className = "",
}: {
  accounts: Account[];
  value: string;
  onChange: (value: string) => void;
  className?: string;
}) {
  const { state } = useFinance();
  const [open, setOpen] = useState(false);

  const visibleAccounts = accounts.filter(
    (account) => !isLegacyGenericAccount(account.name, account.type),
  );
  const selected =
    visibleAccounts.find((a) => a.id === value) ??
    accounts.find((a) => a.id === value) ??
    visibleAccounts[0] ??
    accounts[0];

  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={`flex items-center justify-between gap-2.5 text-left ${className}`}
      >
        {selected ? (
          <span className="flex min-w-0 items-center gap-2.5">
            <AccountLogo name={selected.name} type={selected.type} size="sm" />
            <span className="truncate font-medium text-navy">
              {selected.name}
            </span>
          </span>
        ) : (
          <span className="text-muted">Pilih rekening</span>
        )}
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          className="shrink-0 text-muted"
          aria-hidden
        >
          <path
            d="m6 9 6 6 6-6"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </button>

      {open ? (
        <div
          className="fixed inset-0 z-40 flex items-end justify-center bg-navy/40"
          onClick={() => setOpen(false)}
        >
          <div
            className="max-h-[75dvh] w-full max-w-[430px] overflow-y-auto rounded-t-[28px] bg-cream p-5 pb-8 shadow-2xl animate-[fadeIn_160ms_ease-out]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-teal">Pilih sumber</p>
                <h2 className="text-lg font-semibold text-navy">Rekening</h2>
              </div>
              <button
                type="button"
                onClick={() => setOpen(false)}
                className="flex h-8 w-8 items-center justify-center rounded-full bg-white text-lg text-muted shadow-card"
                aria-label="Tutup"
              >
                ×
              </button>
            </div>

            <div className="space-y-4">
              {(["cash", "bank", "ewallet"] as const).map((type) => {
                const items = visibleAccounts
                  .filter((a) => a.type === type)
                  .sort((a, b) => a.name.localeCompare(b.name, "id"));
                if (!items.length) return null;
                return (
                  <div key={type} className="space-y-2">
                    <p className="px-1 text-xs font-medium text-muted">
                      {labels[type]}
                    </p>
                    <div className="space-y-1.5">
                      {items.map((account) => {
                        const active = account.id === selected?.id;
                        const balance = state
                          ? accountBalance(state, account.id)
                          : null;
                        return (
                          <button
                            key={account.id}
                            type="button"
                            onClick={() => {
                              onChange(account.id);
                              setOpen(false);
                            }}
                            className={`flex w-full items-center gap-3 rounded-2xl bg-white px-3.5 py-3 text-left shadow-card transition-colors ${
                              active
                                ? "ring-2 ring-teal"
                                : "border border-line/60"
                            }`}
                          >
                            <AccountLogo
                              name={account.name}
                              type={account.type}
                              size="sm"
                            />
                            <div className="min-w-0 flex-1">
                              <p className="truncate text-sm font-medium text-navy">
                                {account.name}
                              </p>
                              {balance !== null ? (
                                <p className="text-xs tabular-nums text-muted">
                                  {formatRp(balance)}
                                </p>
                              ) : null}
                            </div>
                            {active ? (
                              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-teal text-xs font-bold text-white">
                                ✓
                              </span>
                            ) : null}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      ) : null}
    </>
  );
}
