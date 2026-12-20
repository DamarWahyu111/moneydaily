import { addDays, addMonths, addYears, monthKey, todayISO, uid, nowISO } from "./ids";
import type { AppState, RecurringFrequency, Transaction } from "./types";

export function accountBalance(state: AppState, accountId: string) {
  return state.transactions.reduce((sum, tx) => {
    if (tx.accountId !== accountId) return sum;
    if (tx.type === "in" || tx.type === "transfer-in") return sum + tx.amount;
    return sum - tx.amount;
  }, 0);
}

export function monthTransactions(state: AppState, month = monthKey()) {
  return state.transactions.filter((tx) => tx.date.startsWith(month));
}

export function monthSummary(state: AppState, month = monthKey()) {
  const txs = monthTransactions(state, month);
  let income = 0;
  let expense = 0;
  for (const tx of txs) {
    if (tx.type === "in") income += tx.amount;
    if (tx.type === "out") expense += tx.amount;
  }
  return { income, expense, leftover: income - expense };
}

export function todaySummary(state: AppState, day = todayISO()) {
  let income = 0;
  let expense = 0;
  for (const tx of state.transactions) {
    if (tx.date !== day) continue;
    if (tx.type === "in") income += tx.amount;
    if (tx.type === "out") expense += tx.amount;
  }
  return { income, expense, leftover: income - expense };
}

export function totalBalance(state: AppState) {
  return state.accounts.reduce(
    (sum, acc) => sum + accountBalance(state, acc.id),
    0,
  );
}

export function categorySpent(
  state: AppState,
  categoryId: string,
  month = monthKey(),
) {
  return monthTransactions(state, month)
    .filter((tx) => tx.type === "out" && tx.categoryId === categoryId)
    .reduce((sum, tx) => sum + tx.amount, 0);
}

export function insight(state: AppState) {
  const { income, expense, leftover } = monthSummary(state);
  const prev = monthSummary(state, addMonths(`${monthKey()}-01`, -1).slice(0, 7));
  const top = topCategory(state);
  if (state.transactions.length === 0) {
    return "Belum ada transaksi. Catat yang pertama?";
  }
  if (top && expense > 0) {
    const share = Math.round((top.amount / expense) * 100);
    return `Pengeluaran terbesar: ${top.name} (${share}%).`;
  }
  if (prev.expense > 0 && expense < prev.expense) {
    return "Pengeluaran bulan ini lebih hemat dari bulan lalu.";
  }
  if (leftover < 0) {
    return "Pengeluaran melebihi pemasukan bulan ini.";
  }
  if (income === 0) {
    return "Belum ada uang masuk bulan ini.";
  }
  return "Keuangan bulan ini masih aman. Tetap catat rutin ya.";
}

export function topCategory(state: AppState, month = monthKey()) {
  const map = new Map<string, number>();
  for (const tx of monthTransactions(state, month)) {
    if (tx.type !== "out" || !tx.categoryId) continue;
    map.set(tx.categoryId, (map.get(tx.categoryId) ?? 0) + tx.amount);
  }
  let best: { name: string; amount: number } | null = null;
  for (const [id, amount] of map) {
    const cat = state.categories.find((c) => c.id === id);
    if (!cat) continue;
    if (!best || amount > best.amount) best = { name: cat.name, amount };
  }
  return best;
}

function nextRecurringDate(dateISO: string, freq: RecurringFrequency = "monthly") {
  if (freq === "daily") return addDays(dateISO, 1);
  if (freq === "weekly") return addDays(dateISO, 7);
  if (freq === "yearly") return addYears(dateISO, 1);
  return addMonths(dateISO, 1);
}

export function applyRecurring(state: AppState): AppState {
  const today = todayISO();
  const next: AppState = {
    ...state,
    transactions: [...state.transactions],
    recurring: state.recurring.map((r) => ({ ...r })),
  };

  for (const rec of next.recurring) {
    if (!rec.active) continue;
    let guard = 0;
    while (rec.nextDate <= today && guard < 60) {
      next.transactions.unshift({
        id: uid(),
        type: rec.type,
        amount: rec.amount,
        date: rec.nextDate,
        accountId: rec.accountId,
        categoryId: rec.categoryId,
        note: rec.note || "Otomatis",
        recurringId: rec.id,
        createdAt: nowISO(),
      });
      rec.nextDate = nextRecurringDate(rec.nextDate, rec.frequency ?? "monthly");
      guard += 1;
    }
  }
  return next;
}

export function sortTransactions(txs: Transaction[]) {
  return [...txs].sort((a, b) => {
    if (a.date !== b.date) return b.date < a.date ? -1 : 1;
    return b.createdAt < a.createdAt ? -1 : 1;
  });
}
