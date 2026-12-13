export function uid() {
  return crypto.randomUUID();
}

export function todayISO() {
  return new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
}

export function nowISO() {
  return new Date().toISOString();
}

export function monthKey(date = todayISO()) {
  return date.slice(0, 7);
}

export function addMonths(dateISO: string, months = 1) {
  const [y, m, d] = dateISO.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1 + months, d));
  return dt.toISOString().slice(0, 10);
}
