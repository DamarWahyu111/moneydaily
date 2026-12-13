"use client";

import { parseReceiptAction, type ScanDraft } from "@/actions/scan";
import {
  addSplitExpensesAction,
  addTransactionAction,
} from "@/actions/kas";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, inputClass, ScreenTitle } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { compressImage } from "@/lib/image";
import { parseAmount } from "@/lib/money";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ScanPage() {
  const { state, apply } = useFinance();
  const router = useRouter();
  const s = state!;
  const [image, setImage] = useState("");
  const [draft, setDraft] = useState<ScanDraft | null>(null);
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState(false);
  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const belanja = s.categories.find((c) => c.name === "Belanja" && c.kind === "out");
  const [categoryId, setCategoryId] = useState(
    belanja?.id ?? s.categories.find((c) => c.kind === "out")?.id ?? "",
  );

  async function onFile(file: File) {
    setBusy(true);
    try {
      const dataUrl = await compressImage(file);
      setImage(dataUrl);
      const res = await parseReceiptAction(dataUrl);
      if (res.ok) setDraft(res.draft);
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!draft) return;
    setBusy(true);
    const receipt = {
      image,
      merchant: draft.merchant,
      items: draft.items.filter((i) => i.name && i.amount > 0),
    };
    const res = split
      ? await addSplitExpensesAction({
          date: draft.date,
          accountId,
          categoryId,
          receipt,
          items: draft.items,
        })
      : await addTransactionAction({
          type: "out",
          amount: draft.total,
          date: draft.date,
          accountId,
          categoryId,
          note: draft.merchant || "Belanja dari struk",
          receipt,
        });
    setBusy(false);
    if (apply(res)) router.push("/riwayat");
  }

  return (
    <div>
      <ScreenTitle
        title="Scan struk"
        subtitle="Foto, cek draf, baru simpan."
      />
      <label className="flex h-12 cursor-pointer items-center justify-center rounded-full bg-teal text-sm font-medium text-white">
        {busy ? "Membaca…" : "Ambil / pilih foto"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onFile(file);
          }}
        />
      </label>

      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt="Struk"
          className="mt-4 max-h-56 w-full rounded-2xl object-contain bg-white"
        />
      ) : null}

      {draft ? (
        <div className="mt-4 space-y-3">
          <p className="text-sm text-muted">{draft.hint}</p>
          <Field label="Toko">
            <input
              className={inputClass}
              value={draft.merchant}
              onChange={(e) =>
                setDraft({ ...draft, merchant: e.target.value })
              }
              placeholder="Alfamart, Naga, SPBU…"
            />
          </Field>
          <Field label="Tanggal">
            <input
              type="date"
              className={inputClass}
              value={draft.date}
              onChange={(e) => setDraft({ ...draft, date: e.target.value })}
            />
          </Field>
          <Field label="Total">
            <AmountInput
              value={draft.total}
              onChange={(n) => setDraft({ ...draft, total: n })}
            />
          </Field>
          <div className="space-y-2">
            <p className="text-sm text-muted">Item</p>
            {draft.items.map((item, i) => (
              <div key={i} className="grid grid-cols-[1fr_120px] gap-2">
                <input
                  className={inputClass}
                  placeholder="Nama barang"
                  value={item.name}
                  onChange={(e) => {
                    const items = [...draft.items];
                    items[i] = { ...item, name: e.target.value };
                    setDraft({ ...draft, items });
                  }}
                />
                <input
                  className={inputClass}
                  inputMode="numeric"
                  placeholder="Rp"
                  value={item.amount || ""}
                  onChange={(e) => {
                    const items = [...draft.items];
                    items[i] = { ...item, amount: parseAmount(e.target.value) };
                    setDraft({ ...draft, items });
                  }}
                />
              </div>
            ))}
            <button
              className="text-sm text-teal"
              onClick={() =>
                setDraft({
                  ...draft,
                  items: [...draft.items, { name: "", amount: 0 }],
                })
              }
            >
              + Item
            </button>
          </div>
          <Field label="Rekening">
            <select
              className={inputClass}
              value={accountId}
              onChange={(e) => setAccountId(e.target.value)}
            >
              {s.accounts.map((a) => (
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
              {s.categories
                .filter((c) => c.kind === "out")
                .map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
            </select>
          </Field>
          <label className="flex items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={split}
              onChange={(e) => setSplit(e.target.checked)}
            />
            Pecah per item di riwayat
          </label>
          <Button onClick={save} disabled={busy || draft.total <= 0} className="w-full">
            Simpan pengeluaran
          </Button>
        </div>
      ) : null}
    </div>
  );
}
