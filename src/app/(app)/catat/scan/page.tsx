"use client";

import {
  addSplitExpensesAction,
  addTransactionAction,
} from "@/actions/kas";
import { parseReceiptAction, type ScanDraft } from "@/actions/scan";
import { AccountSelect } from "@/components/account-select";
import { AmountInput } from "@/components/amount-input";
import { Button, Card, Field, ScreenTitle, inputClass } from "@/components/ui";
import { useFinance } from "@/lib/finance-context";
import { todayISO } from "@/lib/ids";
import { compressImage } from "@/lib/image";
import { formatRp, parseAmount } from "@/lib/money";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";

export default function ScanPage() {
  const { state, apply, notifySaved } = useFinance();
  const router = useRouter();
  const s = state!;
  const [image, setImage] = useState("");
  const [draft, setDraft] = useState<ScanDraft | null>(null);
  const [scanError, setScanError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [split, setSplit] = useState(false);
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [accountId, setAccountId] = useState(s.accounts[0]?.id ?? "");
  const belanja = s.categories.find(
    (c) => c.name === "Belanja" && c.kind === "out",
  );
  const [categoryId, setCategoryId] = useState(
    belanja?.id ?? s.categories.find((c) => c.kind === "out")?.id ?? "",
  );

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      for (const track of streamRef.current.getTracks()) {
        track.stop();
      }
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        for (const track of streamRef.current.getTracks()) {
          track.stop();
        }
      }
    };
  }, []);

  useEffect(() => {
    if (cameraOpen && videoRef.current && streamRef.current) {
      videoRef.current.srcObject = streamRef.current;
      void videoRef.current.play().catch(() => {});
    }
  }, [cameraOpen]);

  async function processDataUrl(dataUrl: string) {
    setBusy(true);
    setScanError(null);
    setImage(dataUrl);
    try {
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

  async function openCamera() {
    setCameraError(null);
    if (
      typeof navigator === "undefined" ||
      !navigator.mediaDevices?.getUserMedia
    ) {
      setCameraError(
        "Kamera langsung tidak didukung di browser ini. Gunakan tombol Pilih dari galeri.",
      );
      return;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: "environment" },
          width: { ideal: 1280 },
          height: { ideal: 1920 },
        },
        audio: false,
      });
      streamRef.current = stream;
      setCameraOpen(true);
    } catch (err) {
      const name = err instanceof Error ? err.name : "";
      if (name === "NotAllowedError" || name === "PermissionDeniedError") {
        setCameraError(
          "Izin kamera ditolak. Aktifkan izin kamera di pengaturan aplikasi/browser.",
        );
      } else {
        setCameraError(
          "Kamera tidak tersedia. Coba tutup aplikasi kamera lain atau pilih dari galeri.",
        );
      }
    }
  }

  async function capturePhoto() {
    const video = videoRef.current;
    if (!video) return;
    const vw = video.videoWidth || 720;
    const vh = video.videoHeight || 1280;
    const scale = Math.min(1, 900 / Math.max(vw, vh));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(vw * scale);
    canvas.height = Math.round(vh * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    const dataUrl = canvas.toDataURL("image/jpeg", 0.72);
    stopCamera();
    await processDataUrl(dataUrl);
  }

  async function onFile(file: File) {
    stopCamera();
    setBusy(true);
    try {
      const dataUrl = await compressImage(file);
      await processDataUrl(dataUrl);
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
        subtitle="Arahkan kamera ke struk, cek draf, lalu simpan."
        back
      />

      {cameraOpen ? (
        <Card className="overflow-hidden p-0">
          <div className="relative bg-black">
            <video
              ref={videoRef}
              playsInline
              muted
              autoPlay
              className="max-h-[420px] w-full object-cover"
            />
            <div className="pointer-events-none absolute inset-6 rounded-2xl border-2 border-dashed border-white/70" />
          </div>
          <div className="grid grid-cols-2 gap-2 p-3">
            <Button variant="soft" onClick={stopCamera}>
              Tutup
            </Button>
            <Button onClick={capturePhoto} disabled={busy}>
              {busy ? "Memproses…" : "Ambil foto"}
            </Button>
          </div>
        </Card>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <Button onClick={openCamera} disabled={busy}>
            {busy ? "Membaca…" : "Buka kamera"}
          </Button>
          <label className="flex h-12 cursor-pointer items-center justify-center rounded-full border border-line bg-white px-4 text-sm font-medium text-navy shadow-card">
            Pilih galeri
            <input
              type="file"
              accept="image/*"
              className="hidden"
              disabled={busy}
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) void onFile(file);
              }}
            />
          </label>
        </div>
      )}

      {cameraError ? (
        <p className="mt-3 rounded-xl bg-amber/20 px-3 py-2 text-sm text-navy">
          {cameraError}
        </p>
      ) : null}

      {scanError ? (
        <p className="mt-3 rounded-xl bg-expense/10 px-3 py-2 text-sm text-expense">
          {scanError}
        </p>
      ) : null}

      {image && !cameraOpen ? (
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
