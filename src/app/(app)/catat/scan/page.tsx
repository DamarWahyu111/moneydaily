"use client";

import {
  addSplitExpensesAction,
  addTransactionAction,
} from "@/actions/kas";
import { parseReceiptAction, type ScanDraft } from "@/actions/scan";
import { AccountSelect } from "@/components/account-select";
import { AmountInput } from "@/components/amount-input";
import { Button, Field, ScreenTitle, inputClass } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { compressImage } from "@/lib/image";
import { formatRp, parseAmount } from "@/lib/money";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function ScanPage() {
  const { state, apply, notifySaved } = useFinance();
  const router = useRouter();
  const s = state!;
  const [image, setImage] = useState("");
  const [draft, setDraft] = useState<ScanDraft | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState(false);
  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const belanja = s.categories.find(
    (c) => c.name === "Belanja" && c.kind === "out",
  );
  const [categoryId, setCategoryId] = useState(
    belanja?.id ?? s.categories.find((c) => c.kind === "out")?.id ?? "",
  );

  async function onFile(file: File) {
    setBusy(true);
    setScanError(null);
    try {
      const dataUrl = await compressImage(file);
      setImage(dataUrl);
      const res = await parseReceiptAction(dataUrl);
      if (res.ok) {
        setDraft(res.draft);
      } else {
        setScanError(res.error);
        setDraft({
          merchant: "",
          date: todayISO(),
          total: 0,
          items: [{ name: "", amount: 0 }],
          source: "manual",
          hint: "Pembacaan otomatis gagal. Silakan isi manual dari foto di atas.",
        });
      }
    } finally {
      setBusy(false);
    }
  }

  async function save() {
    if (!draft) return;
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
    if (apply(res) && res.ok) {
      const savedId = res.state.transactions[0]?.id;
      if (savedId) notifySaved(savedId, "Pengeluaran dari struk dicatat");
      router.push("/riwayat");
    }
  }

  return (
    <div>
      <ScreenTitle
        title="Scan struk"
        subtitle="Foto, cek draf, baru simpan."
        back
      />
      <label className="flex h-12 cursor-pointer items-center justify-center rounded-full bg-teal text-sm font-medium text-white">
        {busy ? "Membaca struk…" : "Ambil / pilih foto"}
        <input
          type="file"
          accept="image/*"
          capture="environment"
          className="hidden"
          disabled={busy}
          onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) void onFile(file);
          }}
        />
      </label>

      {scanError ? (
        <p className="mt-3 rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense">
          {scanError}
        </p>
      ) : null}

      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={image}
          alt="Struk"
          className="mt-4 max-h-56 w-full rounded-2xl bg-white object-contain"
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
                  value={item.amount ? formatRp(item.amount) : ""}
                  onChange={(e) => {
                    const items = [...draft.items];
                    items[i] = { ...item, amount: parseAmount(e.target.value) };
                    setDraft({ ...draft, items });
                  }}
                />
              </div>
            ))}
            <button
              type="button"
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
            <AccountSelect
              accounts={s.accounts}
              value={accountId}
              onChange={setAccountId}
              className={inputClass}
            />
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
          <Button
            onClick={save}
            disabled={busy || draft.total <= 0}
            className="w-full"
          >
            Simpan pengeluaran
          </Button>
        </div>
      ) : null}
    </div>
  );
}
