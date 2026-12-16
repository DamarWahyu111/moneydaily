"use client";

import { deleteAccountAction, upsertAccountAction } from "@/actions/kas";
import { Button, Card, Field, inputClass, Money, ScreenTitle } from "@/components/ui";
import { accountBalance } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import type { AccountType } from "@/lib/types";
import { useState } from "react";

export default function RekeningPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const [name, setName] = useState("");
  const [type, setType] = useState<AccountType>("cash");

  return (
    <div>
      <ScreenTitle title="Rekening" subtitle="Saldo dihitung dari transaksi" back />
      <div className="space-y-2">
        {s.accounts.map((a) => (
          <Card key={a.id} className="flex items-center justify-between">
            <div>
              <p className="font-medium">{a.name}</p>
              <p className="text-xs text-muted">{label(a.type)}</p>
              <Money value={accountBalance(s, a.id)} size="sm" />
            </div>
            <button
              className="text-xs text-expense"
              onClick={async () => apply(await deleteAccountAction(a.id))}
            >
              Hapus
            </button>
          </Card>
        ))}
      </div>
      <Card className="mt-4 space-y-3">
        <Field label="Nama rekening baru">
          <input
            className={inputClass}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </Field>
        <Field label="Jenis">
          <select
            className={inputClass}
            value={type}
            onChange={(e) => setType(e.target.value as AccountType)}
          >
            <option value="cash">Tunai</option>
            <option value="bank">Bank</option>
            <option value="ewallet">E-wallet</option>
          </select>
        </Field>
        <Button
          className="w-full"
          onClick={async () => {
            if (apply(await upsertAccountAction({ name, type }))) setName("");
          }}
        >
          Tambah rekening
        </Button>
      </Card>
    </div>
  );
}

function label(t: AccountType) {
  if (t === "cash") return "Tunai";
  if (t === "bank") return "Bank";
  return "E-wallet";
}
