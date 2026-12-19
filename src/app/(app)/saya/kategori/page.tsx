"use client";

import { deleteCategoryAction, upsertCategoryAction } from "@/actions/kas";
import { Button, Card, Field, inputClass, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import type { CategoryKind } from "@/lib/types";
import { useState } from "react";

export default function KategoriPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [name, setName] = useState("");
  const [kind, setKind] = useState<CategoryKind>("out");

  return (
    <div>
      <ScreenTitle title="Kategori" back />
      {(["out", "in"] as const).map((k) => (
        <section key={k} className="mb-4">
          <h2 className="mb-2 text-sm text-muted">
            {k === "out" ? "Pengeluaran" : "Pemasukan"}
          </h2>
          <div className="space-y-2">
            {[...s.categories]
              .filter((c) => c.kind === k)
              .sort((a, b) => Number(a.name === "Lainnya") - Number(b.name === "Lainnya"))
              .map((c) => (
                <Card key={c.id} className="flex items-center justify-between">
                  <p>{c.name}</p>
                  <button
                    className="text-xs text-expense"
                    onClick={async () => apply(await deleteCategoryAction(c.id))}
                  >
                    Hapus
                  </button>
                </Card>
              ))}
          </div>
        </section>
      ))}
      <Card className="space-y-3">
        <Field label="Nama">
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
            onChange={(e) => setKind(e.target.value as CategoryKind)}
          >
            <option value="out">Pengeluaran</option>
            <option value="in">Pemasukan</option>
          </select>
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (apply(await upsertCategoryAction({ name, kind }))) setName("");
          }}
        >
          Tambah kategori
        </Button>
      </Card>
    </div>
  );
}
