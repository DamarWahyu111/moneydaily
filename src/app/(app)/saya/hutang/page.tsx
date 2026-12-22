"use client";

import { deleteDebtAction, payDebtAction, upsertDebtAction } from "@/actions/kas";
import { Button, Card, Field, inputClass, Money, Progress, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { formatRp, parseAmount } from "@/lib/money";
import type { Debt, DebtKind } from "@/lib/types";
import { useState } from "react";

export default function HutangPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [kind, setKind] = useState<DebtKind>("payable");
  const [total, setTotal] = useState(0);
  const [pay, setPay] = useState<Record<string, number>>({});

  function startEdit(d: Debt) {
    setEditingId(d.id);
    setName(d.name);
    setKind(d.kind);
    setTotal(d.total);
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setKind("payable");
    setTotal(0);
  }

  return (
    <div>
      <ScreenTitle
        title="Hutang & piutang"
        subtitle="Hutang = yang kamu harus bayar. Piutang = yang orang hutang ke kamu."
        back
      />
      <div className="space-y-2">
        {s.debts.map((d) => {
          const pct = d.total ? Math.round((d.paid / d.total) * 100) : 0;
          return (
            <Card key={d.id}>
              <div className="flex justify-between">
                <div>
                  <p className="font-medium">{d.name}</p>
                  <p className="text-xs text-muted">
                    {d.kind === "payable"
                      ? "Uang yang kamu hutang"
                      : "Uang yang kamu pinjamkan"}
                  </p>
                </div>
                <div className="space-x-3 text-xs">
                  <button
                    className="text-teal"
                    onClick={() => startEdit(d)}
                  >
                    Edit
                  </button>
                  <button
                    className="text-expense"
                    onClick={async () => apply(await deleteDebtAction(d.id))}
                  >
                    Hapus
                  </button>
                </div>
              </div>
              <p className="mt-2 text-sm">
                <Money value={d.paid} size="sm" /> /{" "}
                <Money value={d.total} size="sm" tone="muted" />
              </p>
              <div className="mt-2">
                <Progress value={pct} />
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className={inputClass}
                  placeholder="Bayar"
                  inputMode="numeric"
                  value={pay[d.id] ? formatRp(pay[d.id]) : ""}
                  onChange={(e) =>
                    setPay({ ...pay, [d.id]: parseAmount(e.target.value) })
                  }
                />
                <Button
                  onClick={async () => {
                    apply(
                      await payDebtAction({
                        id: d.id,
                        amount: pay[d.id] || 0,
                        accountId: s.accounts[0].id,
                      }),
                    );
                    setPay({ ...pay, [d.id]: 0 });
                  }}
                >
                  Catat
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      <Card className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-medium">
            {editingId ? "Edit hutang / piutang" : "Tambah baru"}
          </p>
          {editingId ? (
            <button
              type="button"
              onClick={cancelEdit}
              className="text-xs text-muted"
            >
              Batal
            </button>
          ) : null}
        </div>
        <Field label="Nama orang">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Jenis">
          <select
            className={inputClass}
            value={kind}
            onChange={(e) => setKind(e.target.value as DebtKind)}
          >
            <option value="payable">Saya hutang</option>
            <option value="receivable">Saya pinjamkan</option>
          </select>
        </Field>
        <Field label="Total">
          <input
            className={inputClass}
            inputMode="numeric"
            value={total ? formatRp(total) : ""}
            onChange={(e) => setTotal(parseAmount(e.target.value))}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (
              apply(
                await upsertDebtAction({
                  id: editingId ?? undefined,
                  name,
                  kind,
                  total,
                }),
              )
            ) {
              cancelEdit();
            }
          }}
        >
          {editingId ? "Simpan perubahan" : "Tambah"}
        </Button>
      </Card>
    </div>
  );
}
