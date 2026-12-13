"use client";

import { addTransactionAction } from "@/actions/kas";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, inputClass } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";

export function TxForm({ type }: { type: "in" | "out" }) {
  const { state, apply } = useFinance();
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

  async function save() {
    setBusy(true);
    const res = await addTransactionAction({
      type,
      amount,
      accountId,
      categoryId,
      date,
      note,
    });
    setBusy(false);
    if (apply(res)) router.push("/beranda");
  }

  return (
    <div className="space-y-4">
      <AmountInput value={amount} onChange={setAmount} autoFocus />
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
          value={categoryId}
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
          placeholder="Misal: makan siang"
        />
      </Field>
      <Button onClick={save} disabled={busy || amount <= 0} className="w-full">
        {busy ? "Menyimpan…" : "Simpan"}
      </Button>
    </div>
  );
}
