export function formatRp(n: number) {
  const abs = Math.abs(Math.round(n));
  const formatted = new Intl.NumberFormat("id-ID").format(abs);
  return `Rp ${formatted}`;
}

export function parseAmount(raw: string) {
  const digits = raw.replace(/[^\d]/g, "");
  if (!digits) return 0;
  return Number(digits);
}
