"use client";

import { addTransactionAction } from "@/actions/kas";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, inputClass } from "@/components/ui";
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
    () => state!.categories.filter((c) => c.kind === type),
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
      setBusy(false);
      if (apply(res) && res.ok) {
        const savedId = res.state.transactions[0]?.id;
        if (savedId) {
          notifySaved(
            savedId,
            type === "in" ? "Uang masuk dicatat" : "Uang keluar dicatat",
          );
        }
        router.push("/beranda");
      }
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
      <Field label="Rekening">
        <select
          className={inputClass}
          value={accountId}
          onChange={(e) => setAccountId(e.target.value)}
        >
          {state!.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Kategori">
        <select
          className={inputClass}
          value={effectiveCategoryId}
          onChange={(e) => setCategoryId(e.target.value)}
        >
          {cats.map((c) => (
            <option key={c.id} value={c.id}>
              {c.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label="Tanggal">
        <input
          type="date"
          className={inputClass}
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
        {busy ? "Menyimpan…" : "Simpan"}
      </Button>
    </div>
  );
}
