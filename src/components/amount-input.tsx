"use client";

import { formatRp, parseAmount } from "@/lib/money";
import { inputClass } from "@/components/ui";

export function AmountInput({
  value,
  onChange,
  autoFocus,
}: {
  value: number;
  onChange: (n: number) => void;
  autoFocus?: boolean;
}) {
  return (
    <input
      inputMode="numeric"
      autoFocus={autoFocus}
      className={`${inputClass} text-center text-2xl font-semibold tabular-nums`}
      value={value ? formatRp(value) : ""}
      placeholder="Rp 0"
      onChange={(e) => onChange(parseAmount(e.target.value))}
    />
  );
}
