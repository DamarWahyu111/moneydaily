"use client";

import {
  contributeGoalAction,
  deleteGoalAction,
  upsertGoalAction,
} from "@/actions/kas";
import { Button, Card, Field, inputClass, Money, Progress, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { formatRp, parseAmount } from "@/lib/money";
import type { Goal } from "@/lib/types";
import { useState } from "react";

function estimateEta(remaining: number, monthlyPace: number) {
  if (remaining <= 0) return "Sudah tercapai";
  if (monthlyPace <= 0) return "Isi setoran bulanan untuk lihat perkiraan";
  const months = Math.ceil(remaining / monthlyPace);
  const dt = new Date();
  dt.setMonth(dt.getMonth() + months);
  const label = dt.toLocaleDateString("id-ID", {
    month: "short",
    year: "numeric",
  });
  return `Kira-kira ${months} bulan lagi (${label})`;
}

export default function TabunganPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [editingId, setEditingId] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [target, setTarget] = useState(0);
  const [add, setAdd] = useState<Record<string, number>>({});
  const [pace, setPace] = useState<Record<string, number>>({});

  function startEdit(g: Goal) {
    setEditingId(g.id);
    setName(g.name);
    setTarget(g.target);
  }

  function cancelEdit() {
    setEditingId(null);
    setName("");
    setTarget(0);
  }

  return (
    <div>
      <ScreenTitle title="Target tabungan" subtitle="Progress bar yang jelas" back />
      <div className="space-y-2">
        {s.goals.map((g) => {
          const pct = g.target ? Math.round((g.saved / g.target) * 100) : 0;
          const remaining = Math.max(0, g.target - g.saved);
          const monthlyPace = pace[g.id] ?? 500000;
          return (
            <Card key={g.id}>
              <div className="flex justify-between">
                <p className="font-medium">{g.name}</p>
                <div className="space-x-3 text-xs">
                  <button
                    className="text-teal"
                    onClick={() => startEdit(g)}
                  >
                    Edit
                  </button>
                  <button
                    className="text-expense"
                    onClick={async () => apply(await deleteGoalAction(g.id))}
                  >
                    Hapus
                  </button>
                </div>
              </div>
              <p className="mt-1 text-sm text-muted">
                <Money value={g.saved} size="sm" /> dari{" "}
                <Money value={g.target} size="sm" tone="muted" /> ({pct}%)
              </p>
              <div className="mt-2">
                <Progress value={pct} />
              </div>
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-xs text-muted">
                <span>
                  Sisa <Money value={remaining} size="sm" tone="muted" />
                </span>
                <span>{estimateEta(remaining, monthlyPace)}</span>
              </div>
              {remaining > 0 ? (
                <div className="mt-2 flex items-center gap-2 text-xs text-muted">
                  <span className="shrink-0">Jika nabung / bln:</span>
                  <input
                    className="h-8 w-28 rounded-lg border border-line bg-white px-2 text-xs text-navy outline-none focus:border-teal"
                    inputMode="numeric"
                    value={monthlyPace ? formatRp(monthlyPace) : ""}
                    onChange={(e) =>
                      setPace({ ...pace, [g.id]: parseAmount(e.target.value) })
                    }
                  />
                </div>
              ) : null}
              <div className="mt-3 flex gap-2">
                <input
                  className={inputClass}
                  placeholder="Setor"
                  inputMode="numeric"
                  value={add[g.id] ? formatRp(add[g.id]) : ""}
                  onChange={(e) =>
                    setAdd({ ...add, [g.id]: parseAmount(e.target.value) })
                  }
                />
                <Button
                  onClick={async () => {
                    apply(
                      await contributeGoalAction({
                        id: g.id,
                        amount: add[g.id] || 0,
                        accountId: s.accounts[0].id,
                      }),
                    );
                    setAdd({ ...add, [g.id]: 0 });
                  }}
                >
                  Setor
                </Button>
              </div>
            </Card>
          );
        })}
      </div>
      <Card className="mt-4 space-y-3">
        <div className="flex items-center justify-between">
          <p className="font-medium">
            {editingId ? "Edit target tabungan" : "Buat target baru"}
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
        <Field label="Nama target">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="Liburan"
          />
        </Field>
        <Field label="Target">
          <input
            className={inputClass}
            inputMode="numeric"
            value={target ? formatRp(target) : ""}
            onChange={(e) => setTarget(parseAmount(e.target.value))}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (
              apply(
                await upsertGoalAction({
                  id: editingId ?? undefined,
                  name,
                  target,
                }),
              )
            ) {
              cancelEdit();
            }
          }}
        >
          {editingId ? "Simpan perubahan" : "Buat target"}
        </Button>
      </Card>
    </div>
  );
}
