"use client";

import {
  deleteRecurringAction,
  toggleRecurringAction,
  upsertRecurringAction,
} from "@/actions/kas";
import { AccountSelect } from "@/components/account-select";
import { Button, Card, Field, inputClass, Money, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { formatRp, parseAmount } from "@/lib/money";
import type { RecurringFrequency } from "@/lib/types";
import { useState } from "react";

const freqLabels: Record<RecurringFrequency, string> = {
  daily: "Harian",
  weekly: "Mingguan",
  monthly: "Bulanan",
  yearly: "Tahunan",
};

export default function LanggananPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [type, setType] = useState<"in" | "out">("out");
  const [amount, setAmount] = useState(0);
  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const cats = s.categories.filter((c) => c.kind === type);
  const [categoryId, setCategoryId] = useState(cats[0]?.id ?? "");
  const [note, setNote] = useState("");
  const [nextDate, setNextDate] = useState(todayISO());
  const [frequency, setFrequency] = useState<RecurringFrequency>("monthly");

  return (
    <div>
      <ScreenTitle
        title="Transaksi berulang"
        subtitle="Otomatis tercatat sesuai jadwal (harian, mingguan, bulanan, tahunan)"
        back
      />
      <div className="space-y-2">
        {s.recurring.map((r) => (
          <Card key={r.id}>
            <div className="flex justify-between">
              <div>
                <p className="font-medium">{r.note || "Langganan"}</p>
                <p className="text-xs text-muted">
                  {r.type === "in" ? "Masuk" : "Keluar"} ·{" "}
                  {freqLabels[r.frequency ?? "monthly"]} · berikutnya{" "}
                  {r.nextDate} · {r.active ? "aktif" : "berhenti"}
                </p>
                <Money value={r.amount} size="sm" tone={r.type === "in" ? "in" : "out"} />
              </div>
              <div className="space-x-2 text-xs">
                <button
                  className="text-teal"
                  onClick={async () => apply(await toggleRecurringAction(r.id))}
                >
                  {r.active ? "Pause" : "Jalan"}
                </button>
                <button
                  className="text-expense"
                  onClick={async () => apply(await deleteRecurringAction(r.id))}
                >
                  Hapus
                </button>
              </div>
            </div>
          </Card>
        ))}
      </div>
      <Card className="mt-4 space-y-3">
        <Field label="Jenis">
          <select
            className={inputClass}
            value={type}
            onChange={(e) => {
              const t = e.target.value as "in" | "out";
              setType(t);
              setCategoryId(
                s.categories.find((c) => c.kind === t)?.id ?? "",
              );
            }}
          >
            <option value="out">Pengeluaran (tagihan, Netflix)</option>
            <option value="in">Pemasukan (gaji)</option>
          </select>
        </Field>
        <Field label="Nominal">
          <input
            className={inputClass}
            inputMode="numeric"
            value={amount ? formatRp(amount) : ""}
            onChange={(e) => setAmount(parseAmount(e.target.value))}
          />
        </Field>
        <Field label="Rekening">
          <AccountSelect accounts={s.accounts} value={accountId} onChange={setAccountId} className={inputClass} />
        </Field>
        <Field label="Kategori">
          <select
            className={inputClass}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {s.categories
              .filter((c) => c.kind === type)
              .map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
          </select>
        </Field>
        <Field label="Catatan">
          <input
            className={inputClass}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Netflix / Gaji"
          />
        </Field>
        <Field label="Frekuensi">
          <select
            className={inputClass}
            value={frequency}
            onChange={(e) =>
              setFrequency(e.target.value as RecurringFrequency)
            }
          >
            <option value="daily">Harian (tiap hari)</option>
            <option value="weekly">Mingguan (tiap minggu)</option>
            <option value="monthly">Bulanan (tiap bulan)</option>
            <option value="yearly">Tahunan (tiap tahun)</option>
          </select>
        </Field>
        <Field label="Tanggal berikutnya">
          <input
            type="date"
            className={inputClass}
            value={nextDate}
            onChange={(e) => setNextDate(e.target.value)}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (
              apply(
                await upsertRecurringAction({
                  type,
                  amount,
                  accountId,
                  categoryId,
                  note,
                  nextDate,
                  frequency,
                }),
              )
            ) {
              setAmount(0);
              setNote("");
            }
          }}
        >
          Simpan langganan
        </Button>
      </Card>
    </div>
  );
}
