import type { AccountType } from "./types";

export const BANK_OPTIONS = [
  "BCA",
  "BRI",
  "BNI",
  "Mandiri",
  "BSI",
  "CIMB Niaga",
  "Permata",
  "Danamon",
  "BTN",
  "Jago",
  "SeaBank",
  "Blu by BCA",
] as const;

export const EWALLET_OPTIONS = [
  "GoPay",
  "OVO",
  "DANA",
  "ShopeePay",
  "LinkAja",
  "iSaku",
  "Sakuku",
  "Jenius Pay",
  "AstraPay",
  "PayPal",
  "AirTM",
] as const;

export const ACCOUNT_PROVIDER_OPTIONS: Record<"bank" | "ewallet", readonly string[]> = {
  bank: BANK_OPTIONS,
  ewallet: EWALLET_OPTIONS,
};

export function accountInitial(name: string) {
  return name.trim().slice(0, 2).toUpperCase();
}

export function accountTypeLabel(type: AccountType) {
  if (type === "cash") return "Tunai";
  if (type === "bank") return "Bank";
  return "E-Wallet";
}

export function isLegacyGenericAccount(name: string, type: AccountType) {
  return (type === "bank" && name.trim().toLowerCase() === "bank") ||
    (type === "ewallet" && name.trim().toLowerCase() === "e-wallet");
}
