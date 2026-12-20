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

// Official/logo-specific assets take priority over a domain favicon. This keeps
// product brands (for example Sakuku versus BCA) from being shown as their
// parent company's favicon. The UI always falls back to initials if an asset
// changes or becomes unavailable.
const PROVIDER_LOGOS: Record<string, string> = {
  Jago: "https://www.jago.com/images/brand/logo-jago-yellow-re.svg",
  SeaBank: "https://upload.wikimedia.org/wikipedia/commons/a/ac/SeaBank.svg",
  OVO: "https://upload.wikimedia.org/wikipedia/commons/e/eb/Logo_ovo_purple.svg",
  LinkAja: "https://upload.wikimedia.org/wikipedia/commons/8/85/LinkAja.svg",
  AstraPay: "https://astrapay.com/static-assets/images/navigation/astrapay-blue-right.svg",
  // iSaku and Sakuku are separate products, not Indomaret/BCA accounts.
  iSaku: "https://cdn.brandfetch.io/id-6S22tgh/w/400/h/400/theme/dark/icon.png?c=1bxid64Mup7aczewSAYMX&t=1771569400277",
  Sakuku: "https://is1-ssl.mzstatic.com/image/thumb/Purple211/v4/58/fd/fe/58fdfe80-fb27-6f41-9a3a-332e05787ce9/AppIcon-1x_U007emarketing-0-5-0-85-220-0.png/1200x630wa.png",
};

// Favicons are retained for providers whose official logo asset is not exposed
// as a stable public file. They still resolve from each provider's own domain.
const PROVIDER_DOMAINS: Record<string, string> = {
  BCA: "bca.co.id",
  BRI: "bri.co.id",
  BNI: "bni.co.id",
  Mandiri: "bankmandiri.co.id",
  BSI: "bankbsi.co.id",
  "CIMB Niaga": "cimbniaga.co.id",
  Permata: "permatabank.com",
  Danamon: "danamon.co.id",
  BTN: "btn.co.id",
  Jago: "bankjago.com",
  SeaBank: "seabank.co.id",
  "Blu by BCA": "blu.id",
  GoPay: "gopay.co.id",
  OVO: "ovo.id",
  DANA: "dana.id",
  ShopeePay: "shopeepay.co.id",
  LinkAja: "linkaja.id",
  iSaku: "isaku.co.id",
  Sakuku: "sakuku.com",
  "Jenius Pay": "jenius.com",
  AstraPay: "astrapay.com",
  PayPal: "paypal.com",
  AirTM: "airtm.com",
};

export function accountLogoUrl(name: string) {
  const logo = PROVIDER_LOGOS[name];
  if (logo) return logo;

  const domain = PROVIDER_DOMAINS[name];
  return domain ? `https://www.google.com/s2/favicons?domain=${domain}&sz=128` : null;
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
