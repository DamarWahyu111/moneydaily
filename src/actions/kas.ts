"use server";

import { requireUser } from "@/actions/auth";
import { ACCOUNT_PROVIDER_OPTIONS } from "@/lib/account-options";
import { applyRecurring } from "@/lib/finance";
import { nowISO, todayISO, uid } from "@/lib/ids";
import { uploadReceiptImage } from "@/lib/storage";
import { saveUserState } from "@/lib/store";
import type {
  AccountType,
  ActionResult,
  AppState,
  CategoryKind,
  DebtKind,
  Receipt,
  RecurringFrequency,
} from "@/lib/types";

async function mutate(
  fn: (state: AppState) => AppState | { error: string },
): Promise<ActionResult> {
  const user = await requireUser();
  const current = applyRecurring(user.state);
  const next = fn(current);
  if ("error" in next) return { ok: false, error: next.error };
  await saveUserState(user.id, next);
  return { ok: true, state: next };
}

function validateTransactionReferences(
  state: AppState,
  input: { accountId: string; categoryId?: string; type: "in" | "out" },
) {
  if (!state.accounts.some((account) => account.id === input.accountId)) {
    return "Pilih rekening yang tersedia.";
  }
  if (input.categoryId) {
    const category = state.categories.find((item) => item.id === input.categoryId);
    if (!category || category.kind !== input.type) {
      return "Kategori tidak sesuai dengan jenis transaksi.";
    }
  }
  return null;
}

export async function addTransactionAction(input: {
  type: "in" | "out";
  amount: number;
  date?: string;
  accountId: string;
  categoryId?: string;
  note?: string;
  receipt?: Receipt;
}): Promise<ActionResult> {
  if (!input.amount || input.amount <= 0) {
    return { ok: false, error: "Nominal harus lebih dari 0." };
  }
  const user = await requireUser();
  let receipt = input.receipt;
  if (receipt?.image) {
    receipt = {
      ...receipt,
      image: await uploadReceiptImage(user.id, receipt.image),
    };
  }
  return mutate((state) => {
    const referenceError = validateTransactionReferences(state, input);
    if (referenceError) return { error: referenceError };
    state.transactions.unshift({
      id: uid(),
      type: input.type,
      amount: Math.round(input.amount),
      date: input.date || todayISO(),
      accountId: input.accountId,
      categoryId: input.categoryId,
      note: input.note?.trim() || "",
      receipt,
      createdAt: nowISO(),
    });
    return state;
  });
}

export async function addSplitExpensesAction(input: {
  date?: string;
  accountId: string;
  categoryId?: string;
  receipt?: Receipt;
  items: { name: string; amount: number }[];
}): Promise<ActionResult> {
  const items = input.items.filter((i) => i.amount > 0 && i.name.trim());
  if (items.length === 0) return { ok: false, error: "Tidak ada item." };
  const user = await requireUser();
  let receipt = input.receipt;
  if (receipt?.image) {
    receipt = {
      ...receipt,
      image: await uploadReceiptImage(user.id, receipt.image),
    };
  }
  return mutate((state) => {
    const referenceError = validateTransactionReferences(state, { ...input, type: "out" });
    if (referenceError) return { error: referenceError };
    for (const item of items.reverse()) {
      state.transactions.unshift({
        id: uid(),
        type: "out",
        amount: Math.round(item.amount),
        date: input.date || todayISO(),
        accountId: input.accountId,
        categoryId: input.categoryId,
        note: item.name.trim(),
        receipt,
        createdAt: nowISO(),
      });
    }
    return state;
  });
}

export async function updateTransactionAction(input: {
  id: string;
  amount: number;
  date: string;
  accountId: string;
  categoryId?: string;
  note: string;
}): Promise<ActionResult> {
  return mutate((state) => {
    const tx = state.transactions.find((t) => t.id === input.id);
    if (!tx) return { error: "Transaksi tidak ditemukan." };
    if (tx.type === "transfer-in" || tx.type === "transfer-out") {
      return { error: "Transfer lama tidak dapat diubah." };
    }
    const referenceError = validateTransactionReferences(state, {
      accountId: input.accountId,
      categoryId: input.categoryId,
      type: tx.type,
    });
    if (referenceError) return { error: referenceError };
    tx.amount = Math.round(input.amount);
    tx.date = input.date;
    tx.accountId = input.accountId;
    tx.categoryId = input.categoryId;
    tx.note = input.note;
    return state;
  });
}

export async function deleteTransactionAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    const tx = state.transactions.find((t) => t.id === id);
    if (!tx) return { error: "Transaksi tidak ditemukan." };
    if (tx.transferId) {
      state.transactions = state.transactions.filter(
        (t) => t.transferId !== tx.transferId,
      );
    } else {
      state.transactions = state.transactions.filter((t) => t.id !== id);
    }
    return state;
  });
}

export async function upsertAccountAction(input: {
  id?: string;
  name: string;
  type: AccountType;
  initialBalance?: number;
}): Promise<ActionResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Nama rekening wajib." };
  if (!(["cash", "bank", "ewallet"] as const).includes(input.type)) {
    return { ok: false, error: "Jenis rekening tidak valid." };
  }
  if (input.type !== "cash" && !ACCOUNT_PROVIDER_OPTIONS[input.type].includes(name)) {
    return { ok: false, error: "Pilih bank atau e-wallet dari daftar yang tersedia." };
  }
  if (input.initialBalance && input.initialBalance < 0) {
    return { ok: false, error: "Saldo awal tidak boleh negatif." };
  }
  return mutate((state) => {
    if (input.id) {
      const acc = state.accounts.find((a) => a.id === input.id);
      if (!acc) return { error: "Rekening tidak ditemukan." };
      if (state.accounts.some((account) => account.id !== input.id && account.type === input.type && account.name.toLowerCase() === name.toLowerCase())) {
        return { error: "Rekening dengan nama dan jenis tersebut sudah ada." };
      }
      acc.name = name;
      acc.type = input.type;
    } else {
      if (state.accounts.some((account) => account.type === input.type && account.name.toLowerCase() === name.toLowerCase())) {
        return { error: "Rekening dengan nama dan jenis tersebut sudah ada." };
      }
      const id = uid();
      state.accounts.push({ id, name, type: input.type });
      if (input.initialBalance && input.initialBalance > 0) {
        state.transactions.unshift({
          id: uid(),
          type: "in",
          amount: Math.round(input.initialBalance),
          date: todayISO(),
          accountId: id,
          note: `Saldo awal ${name}`,
          createdAt: nowISO(),
        });
      }
    }
    return state;
  });
}

export async function deleteAccountAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    if (state.accounts.length <= 1) {
      return { error: "Minimal satu rekening." };
    }
    if (state.transactions.some((t) => t.accountId === id)) {
      return { error: "Masih ada transaksi di rekening ini." };
    }
    state.accounts = state.accounts.filter((a) => a.id !== id);
    return state;
  });
}

export async function upsertCategoryAction(input: {
  id?: string;
  name: string;
  kind: CategoryKind;
}): Promise<ActionResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Nama kategori wajib." };
  return mutate((state) => {
    if (input.id) {
      const cat = state.categories.find((c) => c.id === input.id);
      if (!cat) return { error: "Kategori tidak ditemukan." };
      cat.name = name;
    } else {
      state.categories.push({ id: uid(), name, kind: input.kind });
    }
    return state;
  });
}

export async function deleteCategoryAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    state.categories = state.categories.filter((c) => c.id !== id);
    state.budgets = state.budgets.filter((b) => b.categoryId !== id);
    return state;
  });
}

export async function upsertBudgetAction(input: {
  categoryId: string;
  monthlyLimit: number;
}): Promise<ActionResult> {
  if (input.monthlyLimit <= 0) {
    return { ok: false, error: "Limit harus lebih dari 0." };
  }
  return mutate((state) => {
    const existing = state.budgets.find((b) => b.categoryId === input.categoryId);
    if (existing) existing.monthlyLimit = Math.round(input.monthlyLimit);
    else
      state.budgets.push({
        id: uid(),
        categoryId: input.categoryId,
        monthlyLimit: Math.round(input.monthlyLimit),
      });
    return state;
  });
}

export async function deleteBudgetAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    state.budgets = state.budgets.filter((b) => b.id !== id);
    return state;
  });
}

export async function upsertDebtAction(input: {
  id?: string;
  name: string;
  kind: DebtKind;
  total: number;
  note?: string;
}): Promise<ActionResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Nama wajib diisi." };
  if (input.total <= 0) return { ok: false, error: "Nominal tidak valid." };
  return mutate((state) => {
    if (input.id) {
      const d = state.debts.find((x) => x.id === input.id);
      if (!d) return { error: "Data tidak ditemukan." };
      d.name = name;
      d.kind = input.kind;
      d.total = Math.round(input.total);
      d.note = input.note?.trim() || "";
    } else {
      state.debts.push({
        id: uid(),
        name,
        kind: input.kind,
        total: Math.round(input.total),
        paid: 0,
        note: input.note?.trim() || "",
      });
    }
    return state;
  });
}

export async function payDebtAction(input: {
  id: string;
  amount: number;
  accountId: string;
}): Promise<ActionResult> {
  if (input.amount <= 0) return { ok: false, error: "Nominal tidak valid." };
  return mutate((state) => {
    const d = state.debts.find((x) => x.id === input.id);
    if (!d) return { error: "Data tidak ditemukan." };
    if (!state.accounts.some((account) => account.id === input.accountId)) {
      return { error: "Pilih rekening yang tersedia." };
    }
    const pay = Math.min(Math.round(input.amount), d.total - d.paid);
    d.paid += pay;
    const isPayable = d.kind === "payable";
    state.transactions.unshift({
      id: uid(),
      type: isPayable ? "out" : "in",
      amount: pay,
      date: todayISO(),
      accountId: input.accountId,
      note: isPayable ? `Bayar hutang ke ${d.name}` : `Terima dari ${d.name}`,
      createdAt: nowISO(),
    });
    return state;
  });
}

export async function upsertGoalAction(input: {
  id?: string;
  name: string;
  target: number;
  note?: string;
}): Promise<ActionResult> {
  const name = input.name.trim();
  if (!name) return { ok: false, error: "Nama target wajib." };
  if (input.target <= 0) return { ok: false, error: "Target tidak valid." };
  return mutate((state) => {
    if (input.id) {
      const g = state.goals.find((x) => x.id === input.id);
      if (!g) return { error: "Target tidak ditemukan." };
      g.name = name;
      g.target = Math.round(input.target);
      g.note = input.note?.trim() || "";
    } else {
      state.goals.push({
        id: uid(),
        name,
        target: Math.round(input.target),
        saved: 0,
        note: input.note?.trim() || "",
      });
    }
    return state;
  });
}

export async function contributeGoalAction(input: {
  id: string;
  amount: number;
  accountId: string;
}): Promise<ActionResult> {
  if (input.amount <= 0) return { ok: false, error: "Nominal tidak valid." };
  return mutate((state) => {
    const g = state.goals.find((x) => x.id === input.id);
    if (!g) return { error: "Target tidak ditemukan." };
    if (!state.accounts.some((account) => account.id === input.accountId)) {
      return { error: "Pilih rekening yang tersedia." };
    }
    const amount = Math.round(input.amount);
    g.saved += amount;
    state.transactions.unshift({
      id: uid(),
      type: "out",
      amount,
      date: todayISO(),
      accountId: input.accountId,
      note: `Tabungan: ${g.name}`,
      createdAt: nowISO(),
    });
    return state;
  });
}

export async function upsertRecurringAction(input: {
  id?: string;
  type: "in" | "out";
  amount: number;
  accountId: string;
  categoryId: string;
  note?: string;
  nextDate: string;
  frequency?: RecurringFrequency;
}): Promise<ActionResult> {
  if (input.amount <= 0) return { ok: false, error: "Nominal tidak valid." };
  const frequency: RecurringFrequency = input.frequency ?? "monthly";
  return mutate((state) => {
    const referenceError = validateTransactionReferences(state, input);
    if (referenceError) return { error: referenceError };
    if (input.id) {
      const r = state.recurring.find((x) => x.id === input.id);
      if (!r) return { error: "Langganan tidak ditemukan." };
      Object.assign(r, {
        type: input.type,
        amount: Math.round(input.amount),
        accountId: input.accountId,
        categoryId: input.categoryId,
        note: input.note?.trim() || "",
        nextDate: input.nextDate,
        frequency,
      });
    } else {
      state.recurring.push({
        id: uid(),
        type: input.type,
        amount: Math.round(input.amount),
        accountId: input.accountId,
        categoryId: input.categoryId,
        note: input.note?.trim() || "",
        nextDate: input.nextDate,
        frequency,
        active: true,
      });
    }
    return state;
  });
}

export async function toggleRecurringAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    const r = state.recurring.find((x) => x.id === id);
    if (!r) return { error: "Tidak ditemukan." };
    r.active = !r.active;
    return state;
  });
}

export async function deleteRecurringAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    state.recurring = state.recurring.filter((r) => r.id !== id);
    return state;
  });
}

export async function deleteDebtAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    state.debts = state.debts.filter((d) => d.id !== id);
    return state;
  });
}

export async function deleteGoalAction(id: string): Promise<ActionResult> {
  return mutate((state) => {
    state.goals = state.goals.filter((g) => g.id !== id);
    return state;
  });
}
