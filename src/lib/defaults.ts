import { uid } from "./ids";
import type { AppState } from "./types";

export function emptyState(): AppState {
  return {
    accounts: [
      { id: uid(), name: "Tunai", type: "cash" },
      { id: uid(), name: "Bank", type: "bank" },
      { id: uid(), name: "E-wallet", type: "ewallet" },
    ],
    categories: [
      { id: uid(), name: "Gaji", kind: "in" },
      { id: uid(), name: "Bonus", kind: "in" },
      { id: uid(), name: "Lainnya", kind: "in" },
      { id: uid(), name: "Makanan", kind: "out" },
      { id: uid(), name: "Transport", kind: "out" },
      { id: uid(), name: "Bensin", kind: "out" },
      { id: uid(), name: "Belanja", kind: "out" },
      { id: uid(), name: "Tagihan", kind: "out" },
      { id: uid(), name: "Hiburan", kind: "out" },
      { id: uid(), name: "Kesehatan", kind: "out" },
      { id: uid(), name: "Lainnya", kind: "out" },
    ],
    transactions: [],
    budgets: [],
    debts: [],
    goals: [],
    recurring: [],
  };
}

export function demoState(): AppState {
  const state = emptyState();
  const tunai = state.accounts[0];
  const bank = state.accounts[1];
  const gaji = state.categories.find((c) => c.name === "Gaji")!;
  const makan = state.categories.find((c) => c.name === "Makanan")!;
  const belanja = state.categories.find((c) => c.name === "Belanja")!;
  const bensin = state.categories.find((c) => c.name === "Bensin")!;
  const today = new Date().toLocaleDateString("en-CA", {
    timeZone: "Asia/Jakarta",
  });
  const d = (offset: number) => {
    const dt = new Date(`${today}T00:00:00+07:00`);
    dt.setDate(dt.getDate() + offset);
    return dt.toLocaleDateString("en-CA", { timeZone: "Asia/Jakarta" });
  };

  state.transactions = [
    {
      id: uid(),
      type: "in",
      amount: 5_000_000,
      date: d(-10),
      accountId: bank.id,
      categoryId: gaji.id,
      note: "Gaji bulan ini",
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      type: "out",
      amount: 48_500,
      date: d(-2),
      accountId: tunai.id,
      categoryId: makan.id,
      note: "Makan siang",
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      type: "out",
      amount: 125_000,
      date: d(-1),
      accountId: tunai.id,
      categoryId: belanja.id,
      note: "Alfamart",
      createdAt: new Date().toISOString(),
    },
    {
      id: uid(),
      type: "out",
      amount: 50_000,
      date: today,
      accountId: tunai.id,
      categoryId: bensin.id,
      note: "Isi bensin",
      createdAt: new Date().toISOString(),
    },
  ];

  state.budgets = [
    { id: uid(), categoryId: makan.id, monthlyLimit: 1_500_000 },
    { id: uid(), categoryId: belanja.id, monthlyLimit: 800_000 },
  ];

  state.goals = [
    {
      id: uid(),
      name: "Liburan",
      target: 5_000_000,
      saved: 750_000,
      note: "Tabungan jalan-jalan",
    },
  ];

  return state;
}
