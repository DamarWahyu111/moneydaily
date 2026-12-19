"use client";

import { deleteBudgetAction, upsertBudgetAction } from "@/actions/kas";
import { Button, Card, Field, Progress, inputClass } from "@/components/ui";
import { categorySpent } from "@/lib/finance";
import { useFinance } from "@/lib/finance-context";
import { formatRp, parseAmount } from "@/lib/money";
import { useMemo, useState } from "react";

export default function AnggaranPage() {
  const { state, apply } = useFinance();
  const s = state!;
  const categories = s.categories.filter((category) => category.kind === "out");
  const [categoryId, setCategoryId] = useState(categories[0]?.id ?? "");
  const [limit, setLimit] = useState(0);
  const [showForm, setShowForm] = useState(s.budgets.length === 0);
  const summary = useMemo(() => {
    const totalLimit = s.budgets.reduce((total, budget) => total + budget.monthlyLimit, 0);
    const spent = s.budgets.reduce((total, budget) => total + categorySpent(s, budget.categoryId), 0);
    return { totalLimit, spent, remaining: Math.max(0, totalLimit - spent) };
  }, [s]);

  async function saveBudget() {
    const result = await upsertBudgetAction({ categoryId, monthlyLimit: limit });
    if (apply(result) && result.ok) { setLimit(0); setShowForm(false); }
  }

  return <div className="space-y-5">
    <header className="flex items-start justify-between gap-4"><div><p className="section-kicker">Rencana bulan ini</p><h1 className="page-heading">Anggaran</h1><p className="mt-1 text-sm text-muted">Atur batas agar pengeluaran lebih terarah.</p></div><div className="budget-art" aria-hidden><span>Rp</span></div></header>
    <Card className="budget-overview overflow-hidden p-0"><div className="p-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-white/65">Sisa dari total anggaran</p><p className="mt-1 text-2xl font-semibold tabular-nums text-white">{formatRp(summary.remaining)}</p></div><span className="rounded-full bg-white/12 px-2.5 py-1 text-xs font-medium text-white/85">Bulan ini</span></div><div className="mt-5 grid grid-cols-2 gap-3 border-t border-white/10 pt-3"><SummaryNumber label="Terpakai" value={summary.spent} /><SummaryNumber label="Total limit" value={summary.totalLimit} /></div></div><div className="h-1 bg-white/10"><div className="h-full bg-[#a6e3c2]" style={{ width: `${summary.totalLimit ? Math.min(100, (summary.spent / summary.totalLimit) * 100) : 0}%` }} /></div></Card>
    {showForm ? <Card className="space-y-4 border border-line/80 p-4"><div className="flex items-center justify-between"><div><h2 className="font-semibold text-navy">Tambah batas kategori</h2><p className="mt-0.5 text-xs text-muted">Mulai dari pengeluaran yang paling rutin.</p></div><button type="button" className="icon-action" onClick={() => setShowForm(false)} aria-label="Tutup formulir">×</button></div><Field label="Kategori pengeluaran"><select className={inputClass} value={categoryId} onChange={(event) => setCategoryId(event.target.value)}>{categories.map((category) => <option key={category.id} value={category.id}>{category.name}</option>)}</select></Field><Field label="Batas untuk bulan ini"><input className={inputClass} inputMode="numeric" value={limit ? formatRp(limit) : ""} onChange={(event) => setLimit(parseAmount(event.target.value))} placeholder="Contoh: Rp 1.500.000" /></Field><Button className="w-full" onClick={() => void saveBudget()} disabled={!categoryId || limit <= 0}>Simpan anggaran</Button></Card> : <button type="button" onClick={() => setShowForm(true)} className="add-budget-card"><span className="add-budget-icon">+</span><span><strong>Tambah anggaran</strong><small>Pasang batas untuk kategori lain</small></span></button>}
    <section><div className="mb-3"><h2 className="font-semibold text-navy">Pantauan kategori</h2><p className="mt-0.5 text-xs text-muted">{s.budgets.length} kategori sedang dipantau</p></div>{s.budgets.length === 0 ? <BudgetEmpty onAdd={() => setShowForm(true)} /> : <div className="space-y-3">{s.budgets.map((budget) => <BudgetItem key={budget.id} budget={budget} />)}</div>}</section>
    {s.budgets.length > 0 ? <p className="rounded-2xl bg-teal/7 px-4 py-3 text-xs leading-5 text-muted">Tip: mulai dari kategori yang paling sering membuat pengeluaran membengkak, lalu sesuaikan batasnya setelah satu bulan.</p> : null}
  </div>;
}

function SummaryNumber({ label, value }: { label: string; value: number }) { return <div><p className="text-[11px] text-white/55">{label}</p><p className="mt-1 text-sm font-medium tabular-nums text-white">{formatRp(value)}</p></div>; }

function BudgetItem({ budget }: { budget: { id: string; categoryId: string; monthlyLimit: number } }) {
  const { state, apply } = useFinance(); const category = state!.categories.find((item) => item.id === budget.categoryId); const spent = categorySpent(state!, budget.categoryId); const percentage = Math.round((spent / budget.monthlyLimit) * 100); const status = percentage >= 100 ? "Limit terlewati" : percentage >= 80 ? "Mendekati limit" : "Masih aman"; const tone = percentage >= 100 ? "text-expense bg-expense/10" : percentage >= 80 ? "text-[#a66d00] bg-amber/15" : "text-income bg-income/10";
  return <Card className="budget-item border border-line/70 p-4"><div className="flex items-start gap-3"><div className="category-mark" aria-hidden>{(category?.name ?? "K").slice(0, 1).toUpperCase()}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="font-medium text-navy">{category?.name ?? "Kategori"}</p><p className="mt-0.5 text-xs text-muted">{formatRp(spent)} dari {formatRp(budget.monthlyLimit)}</p></div><button type="button" className="icon-action text-expense" aria-label={`Hapus anggaran ${category?.name ?? "kategori"}`} onClick={() => void deleteBudgetAction(budget.id).then(apply)}><TrashIcon /></button></div><div className="mt-3"><Progress value={percentage} /></div><div className="mt-2 flex items-center justify-between gap-2"><span className={`rounded-full px-2 py-0.5 text-[10px] font-medium ${tone}`}>{status}</span><span className="text-xs font-medium tabular-nums text-muted">Sisa {formatRp(Math.max(0, budget.monthlyLimit - spent))}</span></div></div></div></Card>;
}

function BudgetEmpty({ onAdd }: { onAdd: () => void }) { return <Card className="budget-empty text-center"><div className="empty-illustration" aria-hidden><span /><i /><b /></div><h3 className="mt-3 font-semibold text-navy">Belum ada anggaran</h3><p className="mx-auto mt-1 max-w-[250px] text-sm leading-5 text-muted">Mulai dari satu kategori, misalnya makan atau transport.</p><button type="button" onClick={onAdd} className="mt-4 text-sm font-semibold text-teal">Atur anggaran pertama</button></Card>; }
function TrashIcon() { return <svg width="17" height="17" viewBox="0 0 24 24" fill="none" aria-hidden><path d="M4 7h16M10 11v5M14 11v5M6 7l1 13h10l1-13M9 7V4h6v3" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" /></svg>; }
