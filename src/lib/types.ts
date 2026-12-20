export type TxType = "in" | "out" | "transfer-in" | "transfer-out";
export type AccountType = "cash" | "bank" | "ewallet";
export type CategoryKind = "in" | "out";
export type DebtKind = "receivable" | "payable";
export type RecurringFrequency = "daily" | "weekly" | "monthly" | "yearly";

export type Account = {
  id: string;
  name: string;
  type: AccountType;
};

export type Category = {
  id: string;
  name: string;
  kind: CategoryKind;
};

export type ReceiptItem = {
  name: string;
  amount: number;
};

export type Receipt = {
  image: string;
  merchant: string;
  items: ReceiptItem[];
};

export type Transaction = {
  id: string;
  type: TxType;
  amount: number;
  date: string;
  accountId: string;
  categoryId?: string;
  note: string;
  transferId?: string;
  receipt?: Receipt;
  recurringId?: string;
  createdAt: string;
};

export type Budget = {
  id: string;
  categoryId: string;
  monthlyLimit: number;
};

export type Debt = {
  id: string;
  name: string;
  kind: DebtKind;
  total: number;
  paid: number;
  note: string;
};

export type Goal = {
  id: string;
  name: string;
  target: number;
  saved: number;
  note: string;
};

export type Recurring = {
  id: string;
  type: "in" | "out";
  amount: number;
  accountId: string;
  categoryId: string;
  note: string;
  nextDate: string;
  frequency?: RecurringFrequency;
  active: boolean;
};

export type AppState = {
  accounts: Account[];
  categories: Category[];
  transactions: Transaction[];
  budgets: Budget[];
  debts: Debt[];
  goals: Goal[];
  recurring: Recurring[];
};

export type PublicUser = {
  id: string;
  email: string;
  name: string;
  avatarData?: string;
  emailVerified: boolean;
  usingNeon: boolean;
};

export type StoredUser = {
  id: string;
  email: string;
  name: string;
  avatarData?: string;
  passwordHash: string;
  emailVerified?: boolean;
  state: AppState;
  createdAt: string;
};

export type ActionResult<T = AppState> =
  | { ok: true; state: T; user?: PublicUser; token?: string }
  | { ok: false; error: string };
