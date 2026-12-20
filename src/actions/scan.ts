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

type RawParsed = {
  merchant?: string;
  date?: string | null;
  total?: number;
  items?: { name?: string; amount?: number }[];
};

const PROMPT =
  'Baca struk belanja Indonesia ini (Alfamart, Indomaret, Naga, SPBU, warung, dll). Balas JSON murni tanpa markdown: {"merchant":string,"date":"YYYY-MM-DD"|null,"total":number,"items":[{"name":string,"amount":number}]}. Nominal angka rupiah bulat tanpa titik/koma. Jika ragu, perkirakan dari total.';

function buildDraft(parsed: RawParsed): ScanDraft {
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
    merchant: (parsed.merchant || "").trim(),
    date: parsed.date || todayISO(),
    total,
    items: items.length
      ? items
      : [{ name: parsed.merchant || "Belanja", amount: total }],
    source: "ai",
    hint: "Cek dulu sebelum simpan. Struk buram kadang salah baca.",
  };
}

async function parseWithGemini(imageBase64: string, apiKey: string) {
  const match = imageBase64.match(/^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/);
  const mimeType = match?.[1] || "image/jpeg";
  const data = match?.[2] || imageBase64;

  const res = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.5-flash-lite:generateContent?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: PROMPT },
              { inline_data: { mime_type: mimeType, data } },
            ],
          },
        ],
        generationConfig: {
          temperature: 0,
          responseMimeType: "application/json",
        },
      }),
    },
  );

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`Gemini error (${res.status}): ${text.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    candidates?: { content?: { parts?: { text?: string }[] } }[];
  };
  const content = json.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
  return JSON.parse(content) as RawParsed;
}

async function parseWithOpenAI(imageBase64: string, apiKey: string) {
  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      model: "gpt-4o-mini",
      temperature: 0,
      response_format: { type: "json_object" },
      messages: [
        { role: "system", content: PROMPT },
        {
          role: "user",
          content: [
            { type: "text", text: "Baca struk ini." },
            { type: "image_url", image_url: { url: imageBase64 } },
          ],
        },
      ],
    }),
  });

  if (!res.ok) {
    const text = await res.text();
    throw new Error(`OpenAI error (${res.status}): ${text.slice(0, 180)}`);
  }

  const json = (await res.json()) as {
    choices?: { message?: { content?: string } }[];
  };
  const content = json.choices?.[0]?.message?.content || "{}";
  return JSON.parse(content) as RawParsed;
}

export async function parseReceiptAction(
  imageBase64: string,
): Promise<{ ok: true; draft: ScanDraft } | { ok: false; error: string }> {
  if (!imageBase64 || imageBase64.length < 40) {
    return { ok: false, error: "Foto struk tidak valid." };
  }

  const geminiKey = process.env.GEMINI_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;

  if (!geminiKey && !openaiKey) {
    return {
      ok: true,
      draft: {
        merchant: "",
        date: todayISO(),
        total: 0,
        items: [{ name: "", amount: 0 }],
        source: "manual",
        hint: "Isi toko, item, dan total dari foto. Untuk baca otomatis, tambahkan GEMINI_API_KEY di .env.local.",
      },
    };
  }

  try {
    const parsed = geminiKey
      ? await parseWithGemini(imageBase64, geminiKey)
      : await parseWithOpenAI(imageBase64, openaiKey!);
    return { ok: true, draft: buildDraft(parsed) };
  } catch (err) {
    return {
      ok: false,
      error:
        err instanceof Error
          ? err.message
          : "Gagal membaca struk. Coba foto ulang yang lebih jelas.",
    };
  }
}
