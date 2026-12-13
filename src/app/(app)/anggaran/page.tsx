"use client";

import { deleteBudgetAction, upsertBudgetAction } from "@/actions/kas";
import {
  Button,
  Card,
  EmptyState,
  Field,
  inputClass,
  Money,
  Progress,
  ScreenTitle,
} from "@/components/ui";
import { categorySpent } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { parseAmount } from "@/lib/money";
import { useState } from "react";

export default function AnggaranPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const outs = s.categories.filter((c) => c.kind === "out");
  const [categoryId, setCategoryId] = useState(outs[0]?.id ?? "");
  const [limit, setLimit] = useState(0);

  return (
    <div>
      <ScreenTitle
        title="Anggaran"
        subtitle="Limit per kategori bulan ini"
      />
      <Card className="space-y-3">
        <Field label="Kategori">
          <select
            className={inputClass}
            value={categoryId}
            onChange={(e) => setCategoryId(e.target.value)}
          >
            {outs.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </Field>
        <Field label="Limit bulanan">
          <input
            className={inputClass}
            inputMode="numeric"
            value={limit || ""}
            onChange={(e) => setLimit(parseAmount(e.target.value))}
            placeholder="1500000"
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            apply(await upsertBudgetAction({ categoryId, monthlyLimit: limit }));
            setLimit(0);
          }}
        >
          Simpan anggaran
        </Button>
      </Card>

      <div className="mt-4 space-y-2">
        {s.budgets.length === 0 ? (
          <EmptyState title="Belum ada anggaran. Pasang limit biar pengeluaran terasa." />
        ) : (
          s.budgets.map((b) => {
            const cat = s.categories.find((c) => c.id === b.categoryId);
            const spent = categorySpent(s, b.categoryId);
            const pct = Math.round((spent / b.monthlyLimit) * 100);
            return (
              <Card key={b.id}>
                <div className="flex items-start justify-between">
                  <div>
                    <p className="font-medium">{cat?.name ?? "Kategori"}</p>
                    <p className="text-sm text-muted">
                      Terpakai {pct}% · sisa{" "}
                      <Money
                        value={Math.max(0, b.monthlyLimit - spent)}
                        size="sm"
                        tone={pct >= 100 ? "out" : "muted"}
                      />
                    </p>
                  </div>
                  <button
                    className="text-xs text-expense"
                    onClick={async () => apply(await deleteBudgetAction(b.id))}
                  >
                    Hapus
                  </button>
                </div>
                <div className="mt-3">
                  <Progress value={pct} />
                </div>
                <p className="mt-2 text-xs text-muted">
                  <Money value={spent} size="sm" /> dari{" "}
                  <Money value={b.monthlyLimit} size="sm" tone="muted" />
                </p>
              </Card>
            );
          })
        )}
      </div>
    </div>
  );
}
