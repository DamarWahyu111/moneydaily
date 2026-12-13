"use server";

import { todayISO } from "@/lib/ids";

export type ScanDraft = {
  merchant: string;
  date: string;
  total: number;
  items: { name: string; amount: number }[];
  source: "ai" | "manual";
  hint: string;
};

export async function parseReceiptAction(
  imageBase64: string,
): Promise<{ ok: true; draft: ScanDraft } | { ok: false; error: string }> {
  if (!imageBase64 || imageBase64.length < 40) {
    return { ok: false, error: "Foto struk tidak valid." };
  }

  const key = process.env.OPENAI_API_KEY;
  if (!key) {
    return {
      ok: true,
      draft: {
        merchant: "",
        date: todayISO(),
        total: 0,
        items: [{ name: "", amount: 0 }],
        source: "manual",
        hint: "Isi toko, item, dan total dari foto. Untuk baca otomatis, tambahkan OPENAI_API_KEY di .env.local.",
      },
    };
  }

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${key}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: "gpt-4o-mini",
        temperature: 0,
        response_format: { type: "json_object" },
        messages: [
          {
            role: "system",
            content:
              'Baca struk belanja Indonesia. Balas JSON: {"merchant":string,"date":"YYYY-MM-DD"|null,"total":number,"items":[{"name":string,"amount":number}]}. Nominal angka rupiah tanpa titik. Jika ragu, perkirakan dari total.',
          },
          {
            role: "user",
            content: [
              {
                type: "text",
                text: "Baca struk ini. Toko bisa Alfamart, Indomaret, Naga, SPBU, warung, dll.",
              },
              {
                type: "image_url",
                image_url: { url: imageBase64 },
              },
            ],
          },
        ],
      }),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Gagal membaca struk: ${text.slice(0, 180)}` };
    }

    const json = (await res.json()) as {
      choices?: { message?: { content?: string } }[];
    };
    const content = json.choices?.[0]?.message?.content || "{}";
    const parsed = JSON.parse(content) as {
      merchant?: string;
      date?: string | null;
      total?: number;
      items?: { name?: string; amount?: number }[];
    };
    const items = (parsed.items ?? [])
      .map((i) => ({
        name: (i.name || "").trim(),
        amount: Math.round(Number(i.amount) || 0),
      }))
      .filter((i) => i.name || i.amount);
    const total =
      Math.round(Number(parsed.total) || 0) ||
      items.reduce((s, i) => s + i.amount, 0);

    return {
      ok: true,
      draft: {
        merchant: (parsed.merchant || "").trim(),
        date: parsed.date || todayISO(),
        total,
        items: items.length ? items : [{ name: parsed.merchant || "Belanja", amount: total }],
        source: "ai",
        hint: "Cek dulu sebelum simpan. Struk buram kadang salah baca.",
      },
    };
  } catch {
    return { ok: false, error: "Gagal membaca struk. Coba foto ulang yang lebih jelas." };
  }
}
