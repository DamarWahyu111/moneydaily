import type { Account } from "@/lib/types";
import { isLegacyGenericAccount } from "@/lib/account-options";

const labels = { cash: "Tunai", bank: "Bank", ewallet: "E-Wallet" } as const;

export function AccountSelect({ accounts, value, onChange, className }: { accounts: Account[]; value: string; onChange: (value: string) => void; className: string }) {
  return <select className={className} value={value} onChange={(event) => onChange(event.target.value)}>{(["cash", "bank", "ewallet"] as const).map((type) => { const items = accounts.filter((account) => account.type === type && !isLegacyGenericAccount(account.name, account.type)).sort((a, b) => a.name.localeCompare(b.name, "id")); return items.length ? <optgroup key={type} label={labels[type]}>{items.map((account) => <option key={account.id} value={account.id}>{account.name}</option>)}</optgroup> : null; })}</select>;
}
