"use client";

import { upsertAccountAction } from "@/actions/kas";
import { ACCOUNT_PROVIDER_OPTIONS, isLegacyGenericAccount } from "@/lib/account-options";
import { AccountLogo } from "@/components/account-logo";
import { Button, Card, Field, Money, ScreenTitle, inputClass } from "@/components/ui";
import { accountBalance } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { formatRp, parseAmount } from "@/lib/money";
import type { AccountType } from "@/lib/types";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useState } from "react";

const TYPES: { type: AccountType; label: string; description: string }[] = [
  { type: "cash", label: "Tunai", description: "Uang fisik di tangan" },
  { type: "bank", label: "Bank", description: "Saldo dari rekening bank" },
  { type: "ewallet", label: "E-Wallet", description: "Saldo dompet digital" },
];

export default function RekeningPage() {
  const { state, apply } = useFinance();
  const params = useSearchParams();
  const requestedType = params.get("jenis");
  const type: AccountType = requestedType === "bank" || requestedType === "ewallet" ? requestedType : "cash";
  const [selectedProvider, setSelectedProvider] = useState("");
  const [initialBalance, setInitialBalance] = useState(0);
  const s = state!;
  const config = TYPES.find((item) => item.type === type)!;
  const allAccounts = s.accounts.filter((account) => account.type === type);
  const accounts = allAccounts
    .filter((account) => !isLegacyGenericAccount(account.name, account.type))
    .sort((a, b) => a.name.localeCompare(b.name, "id"));
  const providerOptions = type === "cash" ? [] : ACCOUNT_PROVIDER_OPTIONS[type];
  const availableProviders = providerOptions.filter((provider) => !allAccounts.some((account) => account.name.toLocaleLowerCase("id") === provider.toLocaleLowerCase("id")));

  async function addProvider() {
    if (!selectedProvider || type === "cash") return;
    const result = await upsertAccountAction({
      name: selectedProvider,
      type,
      initialBalance,
    });
    if (apply(result) && result.ok) {
      setSelectedProvider("");
      setInitialBalance(0);
    }
  }

  return <div className="space-y-5">
    <ScreenTitle title="Rekening" subtitle="Lihat saldo berdasarkan tempat penyimpanan" back />
    <div className="account-type-tabs" role="tablist" aria-label="Jenis rekening">
      {TYPES.map((item) => <Link key={item.type} href={`/saya/rekening?jenis=${item.type}`} role="tab" aria-selected={type === item.type} className={type === item.type ? "is-active" : ""}><AccountTypeIcon type={item.type} /><span>{item.label}</span></Link>)}
    </div>
    <Card className="account-type-head"><div className="account-type-illustration"><AccountTypeIcon type={type} /></div><div><p className="font-semibold text-navy">{config.label}</p><p className="mt-0.5 text-xs text-muted">{config.description}</p></div></Card>

    <section><div className="mb-3 flex items-center justify-between"><div><h2 className="font-semibold text-navy">Saldo aktif</h2><p className="mt-0.5 text-xs text-muted">Rincian saldo {config.label.toLowerCase()} kamu.</p></div><span className="text-xs font-medium text-muted">{accounts.length} rekening</span></div>{accounts.length ? <div className="space-y-2">{accounts.map((account) => <Card key={account.id} className="account-card border border-line/70"><div className="flex items-center gap-3"><AccountLogo name={account.name} type={account.type} /><div className="min-w-0 flex-1"><p className="truncate font-medium text-navy">{account.name}</p><p className="mt-0.5 text-xs text-muted">{config.label}</p></div><Money value={accountBalance(s, account.id)} size="sm" /></div></Card>)}</div> : <Card className="border border-line/70 py-5 text-center"><p className="text-sm font-medium text-navy">{type === "bank" ? "Pilih bank terlebih dahulu di bawah" : type === "ewallet" ? "Pilih e-wallet terlebih dahulu di bawah" : "Belum ada uang tunai"}</p><p className="mt-1 text-xs text-muted">Rekening akan tampil setelah kamu memilihnya.</p></Card>}</section>

    {type === "cash" ? <Card className="border border-line/70 p-4"><p className="font-semibold text-navy">Catat lewat Catat Cepat</p><p className="mt-1 text-xs leading-5 text-muted">Untuk menambah atau mengurangi saldo tunai, pilih Tunai pada Catat Cepat.</p><Link href="/catat" className="mt-3 inline-flex text-xs font-semibold text-teal">Buka Catat Cepat →</Link></Card> : <Card className="space-y-3 border border-line/70"><div><h2 className="font-semibold text-navy">Tambah {type === "bank" ? "bank" : "e-wallet"}</h2><p className="mt-1 text-xs leading-5 text-muted">Pilih dari daftar resmi. Rekening baru langsung tersedia di Catat Cepat.</p></div><Field label={type === "bank" ? "Pilih bank" : "Pilih e-wallet"}><select className={inputClass} value={selectedProvider} onChange={(event) => setSelectedProvider(event.target.value)}><option value="">Pilih {type === "bank" ? "bank" : "e-wallet"}</option>{availableProviders.map((provider) => <option key={provider} value={provider}>{provider}</option>)}</select></Field><Field label="Saldo awal (opsional)"><input className={inputClass} inputMode="numeric" placeholder="Rp 0" value={initialBalance ? formatRp(initialBalance) : ""} onChange={(event) => setInitialBalance(parseAmount(event.target.value))} /></Field><Button className="w-full" onClick={addProvider} disabled={!selectedProvider}>Tambahkan</Button></Card>}
  </div>;
}

function AccountTypeIcon({ type }: { type: AccountType }) { return type === "cash" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden><rect x="3" y="6" width="18" height="12" rx="2" stroke="currentColor" strokeWidth="1.8" /><circle cx="12" cy="12" r="2.5" stroke="currentColor" strokeWidth="1.8" /></svg> : type === "bank" ? <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden><path d="m3 10 9-5 9 5M5 10v8m4-8v8m6-8v8m4-8v8M3 20h18" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg> : <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M7 4h10a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2Z" stroke="currentColor" strokeWidth="1.8" /><path d="M9 8h6M9 16h6" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
