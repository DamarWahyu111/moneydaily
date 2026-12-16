"use client";

import {
  deleteTransactionAction,
  updateTransactionAction,
} from "@/actions/kas";
import { Button, Card, EmptyState, Field, inputClass, Money, ScreenTitle } from "@/components/ui";
import { sortTransactions } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { monthKey } from "@/lib/ids";
import { parseAmount } from "@/lib/money";
import { useMemo, useState } from "react";
import type { Transaction } from "@/lib/types";

export default function RiwayatPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [q, setQ] = useState("");
  const [month, setMonth] = useState(monthKey());
  const [kind, setKind] = useState("all");
  const [cat, setCat] = useState("all");
  const [acc, setAcc] = useState("all");
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState<Transaction | null>(null);

  const list = useMemo(() => {
    return sortTransactions(s.transactions).filter((tx) => {
      if (month && !tx.date.startsWith(month)) return false;
      if (kind === "in" && tx.type !== "in") return false;
      if (kind === "out" && tx.type !== "out") return false;
      if (kind === "transfer" && !tx.type.startsWith("transfer")) return false;
      if (cat !== "all" && tx.categoryId !== cat) return false;
      if (acc !== "all" && tx.accountId !== acc) return false;
      if (q) {
        const hay = `${tx.note} ${tx.receipt?.merchant ?? ""}`.toLowerCase();
        if (!hay.includes(q.toLowerCase())) return false;
      }
      return true;
    });
  }, [s.transactions, month, kind, cat, acc, q]);

  return (
    <div>
      <ScreenTitle title="Riwayat" subtitle="Cari dan filter transaksi" />
      <div className="space-y-2">
        <input
          className={inputClass}
          placeholder="Cari catatan / toko"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <div className="grid grid-cols-2 gap-2">
          <input
            type="month"
            className={inputClass}
            value={month}
            onChange={(e) => setMonth(e.target.value)}
          />
          <select
            className={inputClass}
            value={kind}
            onChange={(e) => setKind(e.target.value)}
          >
            <option value="all">Semua jenis</option>
            <option value="in">Uang masuk</option>
            <option value="out">Uang keluar</option>
            <option value="transfer">Transfer</option>
          </select>
          <select
            className={inputClass}
            value={cat}
            onChange={(e) => setCat(e.target.value)}
          >
            <option value="all">Semua kategori</option>
            {s.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
          <select
            className={inputClass}
            value={acc}
            onChange={(e) => setAcc(e.target.value)}
          >
            <option value="all">Semua rekening</option>
            {s.accounts.map((a) => (
              <option key={a.id} value={a.id}>
                {a.name}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="mt-4 space-y-2">
        {list.length === 0 ? (
          <EmptyState title="Tidak ada transaksi di filter ini." />
        ) : (
          <>
            {list.slice(0, limit).map((tx) => {
              const out = tx.type === "out" || tx.type === "transfer-out";
              const catName =
                s.categories.find((c) => c.id === tx.categoryId)?.name ||
                (tx.type.startsWith("transfer")
                  ? "Pindah rekening"
                  : "Tanpa kategori");
              return (
                <button
                  key={tx.id}
                  className="w-full text-left"
                  onClick={() => setOpen(tx)}
                >
                  <Card className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      {tx.receipt?.image ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={tx.receipt.image}
                          alt=""
                          className="h-10 w-10 shrink-0 rounded-lg object-cover bg-cream-2"
                        />
                      ) : null}
                      <div className="min-w-0">
                        <p className="truncate font-medium">
                          {tx.note || tx.receipt?.merchant || catName}
                        </p>
                        <p className="text-xs text-muted">
                          {tx.date} · {catName}
                          {tx.receipt ? " · struk" : ""}
                        </p>
                      </div>
                    </div>
                    <Money value={tx.amount} tone={out ? "out" : "in"} />
                  </Card>
                </button>
              );
            })}
            {list.length > limit ? (
              <Button
                variant="soft"
                className="w-full"
                onClick={() => setLimit((n) => n + 20)}
              >
                Muat 20 lagi ({list.length - limit} tersisa)
              </Button>
            ) : null}
          </>
        )}
      </div>

      {open ? (
        <TxEditor
          tx={open}
          onClose={() => setOpen(null)}
          onSaved={async (res) => {
            if (apply(res)) setOpen(null);
          }}
        />
      ) : null}
    </div>
  );
}

function TxEditor({
  tx,
  onClose,
  onSaved,
}: {
  tx: Transaction;
  onClose: () => void;
  onSaved: (res: Awaited<ReturnType<typeof updateTransactionAction>>) => void;
}) {
  const { state, apply } = useFinance();
  const s = state!;
  const [amount, setAmount] = useState(tx.amount);
  const [date, setDate] = useState(tx.date);
  const [accountId, setAccountId] = useState(tx.accountId);
  const [categoryId, setCategoryId] = useState(tx.categoryId ?? "");
  const [note, setNote] = useState(tx.note);

  const locked = tx.type.startsWith("transfer");

  return (
    <div className="fixed inset-0 z-30 flex items-end justify-center bg-navy/40">
      <div className="w-full max-w-[430px] rounded-t-3xl bg-cream p-4 pb-8">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-semibold">Detail</h2>
          <button onClick={onClose} className="text-sm text-muted">
            Tutup
          </button>
        </div>
        {tx.receipt?.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={tx.receipt.image}
            alt="Struk"
            className="mb-3 max-h-44 w-full rounded-xl object-contain bg-white"
          />
        ) : null}
        {tx.receipt?.merchant || tx.receipt?.items?.length ? (
          <div className="mb-3 rounded-xl bg-white p-3 text-xs">
            {tx.receipt.merchant ? (
              <p className="font-medium text-navy">Toko: {tx.receipt.merchant}</p>
            ) : null}
            {tx.receipt.items.length > 0 ? (
              <ul className="mt-1 space-y-0.5 text-muted">
                {tx.receipt.items.map((item, idx) => (
                  <li key={idx} className="flex justify-between">
                    <span>{item.name}</span>
                    <span className="tabular-nums">
                      Rp {item.amount.toLocaleString("id-ID")}
                    </span>
                  </li>
                ))}
              </ul>
            ) : null}
          </div>
        ) : null}
        <div className="space-y-3">
          <Field label="Nominal">
            <input
              className={inputClass}
              value={amount}
              onChange={(e) => setAmount(parseAmount(e.target.value))}
              disabled={locked}
            />
          </Field>
          <Field label="Tanggal">
            <input
              type="date"
              className={inputClass}
              value={date}
              onChange={(e) => setDate(e.target.value)}
              disabled={locked}
            />
          </Field>
          <Field label="Rekening">
            <select
              className={inputClass}
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
              disabled={locked}
            >
              {s.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </Field>
          {!locked ? (
            <Field label="Kategori">
              <select
                className={inputClass}
                value={categoryId}
                onChange={(e) => setCategoryId(e.target.value)}
              >
                {s.categories
                  .filter((c) => c.kind === tx.type)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </Field>
          ) : null}
          <Field label="Catatan">
            <input
              className={inputClass}
              value={note}
              onChange={(e) => setNote(e.target.value)}
              disabled={locked}
            />
          </Field>
          {!locked ? (
            <Button
              className="w-full"
              onClick={async () => {
                const res = await updateTransactionAction({
                  id: tx.id,
                  amount,
                  date,
                  accountId,
                  categoryId,
                  note,
                });
                onSaved(res);
              }}
            >
              Simpan perubahan
            </Button>
          ) : (
            <p className="text-sm text-muted">
              Transfer diubah dari menu Transfer / hapus pasangan ini.
            </p>
          )}
          <Button
            variant="danger"
            className="w-full"
            onClick={async () => {
              if (!confirm("Hapus transaksi ini?")) return;
              const res = await deleteTransactionAction(tx.id);
              apply(res);
              onClose();
            }}
          >
            Hapus
          </Button>
        </div>
      </div>
    </div>
  );
}
