"use client";

import { transferAction } from "@/actions/kas";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, inputClass, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function TransferPage() {
  const { state, apply } = useFinance();
  const router = useRouter();
  const s = state!;
  const [fromId, setFromId] = useState(s.accounts[0]?.id ?? "");
  const [toId, setToId] = useState(s.accounts[1]?.id ?? s.accounts[0]?.id ?? "");
  const [amount, setAmount] = useState(0);
  const [date, setDate] = useState(todayISO());
  const [note, setNote] = useState("");

  return (
    <div>
      <ScreenTitle
        title="Transfer"
        subtitle="Pindah uang, tidak dihitung pemasukan/pengeluaran"
        back
      />
      <div className="space-y-3">
        <AmountInput value={amount} onChange={setAmount} />
        <Field label="Dari">
          <select
            className={inputClass}
            value={fromId}
            onChange={(e) => setFromId(e.target.value)}
          >
            {s.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Ke">
          <select
            className={inputClass}
            value={toId}
            onChange={(e) => setToId(e.target.value)}
          >
            {s.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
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
        <Field label="Catatan">
          <input
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            const res = await transferAction({
              fromId,
              toId,
              amount,
              date,
              note,
            });
            if (apply(res)) router.push("/riwayat");
          }}
        >
          Pindahkan
        </Button>
      </div>
    </div>
  );
}
