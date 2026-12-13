"use client";

import {
  contributeGoalAction,
  deleteGoalAction,
  upsertGoalAction,
} from "@/actions/kas";
import { Button, Card, Field, inputClass, Money, Progress, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { parseAmount } from "@/lib/money";
import { useState } from "react";

export default function TabunganPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [name, setName] = useState("");
  const [target, setTarget] = useState(0);
  const [add, setAdd] = useState<Record<string, number>>({});

  return (
    <div>
      <ScreenTitle title="Target tabungan" subtitle="Progress bar yang jelas" />
      <div className="space-y-2">
        {s.goals.map((g) => {
          const pct = g.target ? Math.round((g.saved / g.target) * 100) : 0;
          return (
            <Card key={g.id}>
              <div className="flex justify-between">
                <p className="font-medium">{g.name}</p>
                <button
                  className="text-xs text-expense"
                  onClick={async () => apply(await deleteGoalAction(g.id))}
                >
                  Hapus
                </button>
              </div>
              <p className="mt-1 text-sm text-muted">
                <Money value={g.saved} size="sm" /> dari{" "}
                <Money value={g.target} size="sm" tone="muted" /> ({pct}%)
              </p>
              <div className="mt-2">
                <Progress value={pct} />
              </div>
              <div className="mt-3 flex gap-2">
                <input
                  className={inputClass}
                  placeholder="Setor"
                  inputMode="numeric"
                  value={add[g.id] || ""}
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
            value={target || ""}
            onChange={(e) => setTarget(parseAmount(e.target.value))}
          />
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (apply(await upsertGoalAction({ name, target }))) {
              setName("");
              setTarget(0);
            }
          }}
        >
          Buat target
        </Button>
      </Card>
    </div>
  );
}
