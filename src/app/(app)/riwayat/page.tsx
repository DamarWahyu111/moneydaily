"use client";

import { deleteTransactionAction, updateTransactionAction } from "@/actions/kas";
import { AccountSelect } from "@/components/account-select";
import { Button, Card, Field, Money, inputClass } from "@/components/ui";
import { sortTransactions } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { addDays, monthKey, todayISO } from "@/lib/ids";
import { formatRp, parseAmount } from "@/lib/money";
import type { Transaction } from "@/lib/types";
import { useMemo, useState } from "react";

type DatePreset = "month" | "today" | "week" | "all" | "custom";

export default function RiwayatPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const today = todayISO();
  const [query, setQuery] = useState("");
  const [datePreset, setDatePreset] = useState<DatePreset>("month");
  const [month, setMonth] = useState(monthKey());
  const [startDate, setStartDate] = useState(addDays(today, -6));
  const [endDate, setEndDate] = useState(today);
  const [kind, setKind] = useState<"all" | "in" | "out">("all");
  const [category, setCategory] = useState("all");
  const [showFilters, setShowFilters] = useState(false);
  const [limit, setLimit] = useState(20);
  const [open, setOpen] = useState<Transaction | null>(null);

  const list = useMemo(() => sortTransactions(s.transactions).filter((tx) => {
    if (tx.type !== "in" && tx.type !== "out") return false;
    if (datePreset === "today" && tx.date !== today) return false;
    if (datePreset === "week" && (tx.date < addDays(today, -6) || tx.date > today)) return false;
    if (datePreset === "month" && month && !tx.date.startsWith(month)) return false;
    if (datePreset === "custom") {
      if (startDate && tx.date < startDate) return false;
      if (endDate && tx.date > endDate) return false;
    }
    if (kind !== "all" && tx.type !== kind) return false;
    if (category !== "all" && tx.categoryId !== category) return false;
    const words = `${tx.note} ${tx.receipt?.merchant ?? ""}`.toLowerCase();
    return !query || words.includes(query.toLowerCase());
  }), [s.transactions, datePreset, today, month, startDate, endDate, kind, category, query]);

  const totals = useMemo(() => list.reduce((total, tx) => ({ income: total.income + (tx.type === "in" ? tx.amount : 0), expense: total.expense + (tx.type === "out" ? tx.amount : 0) }), { income: 0, expense: 0 }), [list]);

  return <div className="space-y-5">
    <header className="flex items-start justify-between gap-3"><div><p className="section-kicker">Arus uangmu</p><h1 className="page-heading">Riwayat</h1><p className="mt-1 text-sm text-muted">Temukan dan tinjau transaksi dengan cepat.</p></div><div className="history-art" aria-hidden><i /><span /></div></header>
    <div className="grid grid-cols-2 gap-3"><HistoryTotal label="Pemasukan" value={totals.income} tone="income" /><HistoryTotal label="Pengeluaran" value={totals.expense} tone="expense" /></div>
    <section className="space-y-3"><div className="search-field"><SearchIcon /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Cari catatan atau toko" aria-label="Cari transaksi" /><button type="button" aria-label="Tampilkan filter" aria-pressed={showFilters} onClick={() => setShowFilters((value) => !value)} className={`filter-button ${showFilters ? "is-active" : ""}`}><FilterIcon /></button></div><div className="flex gap-2 overflow-x-auto pb-1"><FilterPill label="Semua" active={kind === "all"} onClick={() => setKind("all")} /><FilterPill label="Masuk" active={kind === "in"} onClick={() => setKind("in")} /><FilterPill label="Keluar" active={kind === "out"} onClick={() => setKind("out")} /></div><div className="flex gap-2 overflow-x-auto pb-1"><FilterPill label="Hari ini" active={datePreset === "today"} onClick={() => setDatePreset("today")} /><FilterPill label="7 hari" active={datePreset === "week"} onClick={() => setDatePreset("week")} /><FilterPill label="Bulan ini" active={datePreset === "month"} onClick={() => setDatePreset("month")} /><FilterPill label="Pilih tanggal" active={datePreset === "custom"} onClick={() => setDatePreset("custom")} /><FilterPill label="Semua waktu" active={datePreset === "all"} onClick={() => setDatePreset("all")} /></div>{datePreset === "custom" ? <Card className="grid grid-cols-2 gap-3 border border-line/70 p-3"><Field label="Dari tanggal"><input type="date" className={inputClass} value={startDate} onChange={(event) => setStartDate(event.target.value)} /></Field><Field label="Sampai tanggal"><input type="date" className={inputClass} value={endDate} onChange={(event) => setEndDate(event.target.value)} /></Field></Card> : null}{showFilters ? <Card className="filter-panel grid grid-cols-2 gap-3 border border-line/70 p-3"><Field label="Bulan"><input type="month" className={inputClass} value={month} onChange={(event) => { setMonth(event.target.value); setDatePreset("month"); }} /></Field><Field label="Kategori"><select className={inputClass} value={category} onChange={(event) => setCategory(event.target.value)}><option value="all">Semua kategori</option>{s.categories.map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field></Card> : null}</section>
    <section><div className="mb-3 flex items-center justify-between"><p className="text-sm font-semibold text-navy">{list.length} transaksi ditemukan</p>{(query || kind !== "all" || category !== "all" || datePreset !== "month" || month !== monthKey()) ? <button type="button" className="text-xs font-medium text-teal" onClick={() => { setQuery(""); setKind("all"); setCategory("all"); setDatePreset("month"); setMonth(monthKey()); }}>Reset filter</button> : null}</div>{list.length === 0 ? <EmptyHistory /> : <div className="space-y-2">{list.slice(0, limit).map((tx) => <TransactionRow key={tx.id} transaction={tx} onOpen={() => setOpen(tx)} />)}{list.length > limit ? <Button variant="soft" className="w-full" onClick={() => setLimit((current) => current + 20)}>Tampilkan {Math.min(20, list.length - limit)} lainnya</Button> : null}</div>}</section>
    {open ? <TransactionEditor transaction={open} onClose={() => setOpen(null)} onSaved={(result) => { if (apply(result)) setOpen(null); }} /> : null}
  </div>;
}

function HistoryTotal({ label, value, tone }: { label: string; value: number; tone: "income" | "expense" }) { return <Card className="history-total border border-line/65 p-3.5"><span className={`mini-icon ${tone}`} aria-hidden>{tone === "income" ? "↓" : "↑"}</span><p className="mt-3 text-xs text-muted">{label}</p><p className="mt-1 text-sm font-semibold tabular-nums text-navy">{formatRp(value)}</p></Card>; }
function FilterPill({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) { return <button type="button" onClick={onClick} className={`filter-pill ${active ? "is-active" : ""}`}>{label}</button>; }
function TransactionRow({ transaction, onOpen }: { transaction: Transaction; onOpen: () => void }) { const { state } = useFinance(); const category = state!.categories.find((item) => item.id === transaction.categoryId)?.name ?? "Tanpa kategori"; const account = state!.accounts.find((item) => item.id === transaction.accountId)?.name ?? "Rekening"; const outgoing = transaction.type === "out"; return <button type="button" onClick={onOpen} className="transaction-row"><span className={`transaction-mark ${outgoing ? "out" : "in"}`} aria-hidden>{outgoing ? "↗" : "↙"}</span><span className="min-w-0 flex-1 text-left"><strong>{transaction.note || transaction.receipt?.merchant || category}</strong><small>{formatDate(transaction.date)} · {category} · {account}</small></span><span className="text-right"><Money value={transaction.amount} tone={outgoing ? "out" : "in"} /><small className={outgoing ? "text-expense" : "text-income"}>{outgoing ? "Keluar" : "Masuk"}</small></span></button>; }
function EmptyHistory() { return <Card className="budget-empty text-center"><div className="empty-illustration history" aria-hidden><span /><i /><b /></div><h3 className="mt-3 font-semibold text-navy">Belum ada transaksi</h3><p className="mx-auto mt-1 max-w-[260px] text-sm leading-5 text-muted">Coba ubah kata kunci atau filter yang kamu gunakan.</p></Card>; }

function TransactionEditor({ transaction, onClose, onSaved }: { transaction: Transaction; onClose: () => void; onSaved: (result: Awaited<ReturnType<typeof updateTransactionAction>>) => void }) {
  const { state, apply } = useFinance(); const s = state!; const [amount, setAmount] = useState(transaction.amount); const [date, setDate] = useState(transaction.date); const [accountId, setAccountId] = useState(transaction.accountId); const [categoryId, setCategoryId] = useState(transaction.categoryId ?? ""); const [note, setNote] = useState(transaction.note);
  return <div className="fixed inset-0 z-30 flex items-end justify-center bg-navy/40 p-0"><div className="w-full max-w-[430px] rounded-t-[28px] bg-cream p-5 pb-8 shadow-2xl"><div className="mb-5 flex items-center justify-between"><div><p className="section-kicker">Ubah catatan</p><h2 className="text-lg font-semibold text-navy">Detail transaksi</h2></div><button type="button" onClick={onClose} className="icon-action" aria-label="Tutup">×</button></div><div className="space-y-3"><Field label="Nominal"><input className={inputClass} inputMode="numeric" value={amount ? formatRp(amount) : ""} onChange={(event) => setAmount(parseAmount(event.target.value))} placeholder="Rp 0" /></Field><div className="grid grid-cols-2 gap-3"><Field label="Tanggal"><input type="date" className={inputClass} value={date} onChange={(event) => setDate(event.target.value)} /></Field><Field label="Rekening"><AccountSelect accounts={s.accounts} value={accountId} onChange={setAccountId} className={inputClass} /></Field></div><Field label="Kategori"><select className={inputClass} value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>{s.categories.filter((item) => item.kind === transaction.type).map((item) => <option key={item.id} value={item.id}>{item.name}</option>)}</select></Field><Field label="Catatan"><input className={inputClass} value={note} onChange={(event) => setNote(event.target.value)} /></Field><Button className="w-full" onClick={async () => onSaved(await updateTransactionAction({ id: transaction.id, amount, date, accountId, categoryId, note }))}>Simpan perubahan</Button><button type="button" className="flex h-11 w-full items-center justify-center gap-2 rounded-full text-sm font-medium text-expense" onClick={async () => { if (confirm("Hapus transaksi ini?")) { apply(await deleteTransactionAction(transaction.id)); onClose(); } }}><TrashIcon />Hapus transaksi</button></div></div></div>;
}

function formatDate(value: string) { return new Intl.DateTimeFormat("id-ID", { day: "numeric", month: "short" }).format(new Date(`${value}T00:00:00`)); }
function SearchIcon() { return <svg width="19" height="19" viewBox="0 0 24 24" fill="none" aria-hidden><circle cx="11" cy="11" r="6.5" stroke="currentColor" strokeWidth="1.8" /><path d="m16 16 4 4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function FilterIcon() { return <svg width="18" height="18" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M4 6h16M7 12h10M10 18h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
function TrashIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M4 7h16M10 11v5M14 11v5M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
