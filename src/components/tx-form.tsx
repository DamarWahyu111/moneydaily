"use client";

import { addTransactionAction } from "@/actions/kas";
import { AccountSelect } from "@/components/account-select";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, inputClass } from "@/components/ui";
import { sortCategories } from "@/lib/category-order";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export function TxForm({ type }: { type: "in" | "out" }) {
  const { state, apply, notifySaved, queueOfflineTx } = useFinance();
  const router = useRouter();
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState(state!.accounts[0]?.id ?? "");
  const cats = useMemo(
    () => sortCategories(state!.categories.filter((c) => c.kind === type)),
    [state, type],
  );
  const [categoryId, setCategoryId] = useState(cats[0]?.id ?? "");
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);

  const effectiveCategoryId = cats.some((c) => c.id === categoryId)
    ? categoryId
    : (cats[0]?.id ?? "");

  async function save() {
    if (typeof navigator !== "undefined" && !navigator.onLine) {
      queueOfflineTx({
        type,
        amount,
        accountId,
        categoryId: effectiveCategoryId,
        date,
        note,
      });
      router.push("/beranda");
      return;
    }

    setBusy(true);
    try {
      const res = await addTransactionAction({
        type,
        amount,
        accountId,
        categoryId: effectiveCategoryId,
        date,
        note,
      });
      if (apply(res) && res.ok) {
        const savedId = res.state.transactions[0]?.id;
        if (savedId) {
          notifySaved(
            savedId,
            type === "in" ? "Uang masuk dicatat" : "Uang keluar dicatat",
          );
        }
        router.push("/beranda");
        return;
      }
      setBusy(false);
    } catch {
      setBusy(false);
      queueOfflineTx({
        type,
        amount,
        accountId,
        categoryId: effectiveCategoryId,
        date,
        note,
      });
      router.push("/beranda");
    }
  }

  return (
    <div className="space-y-4">
      <AmountInput value={amount} onChange={setAmount} autoFocus />
      <div className="flex flex-wrap gap-2">
        {[10000, 20000, 50000, 100000].map((v) => (
          <button
            key={v}
            type="button"
            onClick={() => setAmount((prev) => prev + v)}
            className="rounded-full border border-line bg-white px-3 py-1.5 text-xs font-medium text-navy transition-colors active:bg-cream-2"
          >
            +{v / 1000}rb
          </button>
        ))}
        {amount > 0 ? (
          <button
            type="button"
            onClick={() => setAmount(0)}
            className="rounded-full px-3 py-1.5 text-xs text-muted"
          >
            Reset
          </button>
        ) : null}
      </div>
      <Field label={type === "in" ? "Uang masuk ke" : "Bayar dari"}>
        <AccountSelect accounts={state!.accounts} value={accountId} onChange={setAccountId} className={inputClass} />
      </Field>
      <Field label="Kategori">
        <div className="relative">
          <select
            className={`${inputClass} appearance-none pr-10`}
            value={effectiveCategoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {cats.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <svg
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            aria-hidden
            className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-muted"
          >
            <path d="m6 9 6 6 6-6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </div>
      </Field>
      <Field label="Tanggal">
        <input
          type="date"
          className={`${inputClass} date-control`}
          value={date}
          onChange={(e) => setDate(e.target.value)}
        />
      </Field>
      <Field label="Catatan (opsional)">
        <input
          className={inputClass}
          value={note}
          onChange={(e) => setNote(e.target.value)}
          placeholder={type === "in" ? "Misal: gaji, bonus" : "Misal: makan siang"}
        />
      </Field>
      <Button onClick={save} disabled={busy || amount <= 0} className="w-full">
        Simpan
      </Button>
    </div>
  );
}
