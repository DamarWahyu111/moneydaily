"use client";

import { Card, ScreenTitle } from "@/components/ui";
import { downloadExcel } from "@/lib/excel";
import { useFinance } from "@/lib/finance-context";
import Link from "next/link";

const links = [
  { href: "/saya/akun", title: "Akun & keamanan", desc: "Profil, verifikasi Gmail, ganti sandi" },
  { href: "/saya/rekening", title: "Rekening", desc: "Tunai, bank, e-wallet" },
  { href: "/saya/kategori", title: "Kategori", desc: "Makan, bensin, gaji…" },
  { href: "/saya/transfer", title: "Transfer", desc: "Pindah antar rekening" },
  { href: "/saya/hutang", title: "Hutang & piutang", desc: "Yang kamu pinjam / pinjamkan" },
  { href: "/saya/tabungan", title: "Target tabungan", desc: "Progress tujuanmu" },
  { href: "/saya/langganan", title: "Transaksi berulang", desc: "Gaji, cicilan, langganan" },
  { href: "/laporan", title: "Laporan", desc: "Grafik bulan ini" },
];

export default function SayaPage() {
  const { user, state, logout } = useFinance();

  return (
    <div>
      <ScreenTitle title={user?.name ?? "Saya"} subtitle={user?.email} />
      <Card className="mb-4">
        <p className="text-sm text-muted">Penyimpanan</p>
        <p className="mt-1 font-medium">
          {user?.usingNeon
            ? "Neon database (online)"
            : "Lokal di komputer ini. Isi DATABASE_URL Neon di .env.local agar data ikut cloud."}
        </p>
      </Card>
      <div className="space-y-2">
        {links.map((l) => (
          <Link key={l.href} href={l.href}>
            <Card>
              <p className="font-medium">{l.title}</p>
              <p className="text-sm text-muted">{l.desc}</p>
            </Card>
          </Link>
        ))}
        <button
          className="w-full text-left"
          onClick={() => {
            if (
              state!.transactions.length > 500 &&
              !confirm(`Export ${state!.transactions.length} transaksi ke Excel?`)
            ) {
              return;
            }
            downloadExcel(state!);
          }}
        >
          <Card>
            <p className="font-medium">Export Excel</p>
            <p className="text-sm text-muted">Semua transaksi + ringkasan saldo</p>
          </Card>
        </button>
      </div>
      <button
        onClick={() => logout()}
        className="mt-6 w-full text-center text-sm text-expense"
      >
        Keluar
      </button>
    </div>
  );
}
