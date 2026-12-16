import { accountBalance } from "@/lib/finance";
import { formatRp } from "@/lib/money";
import type { AppState } from "@/lib/types";
import * as XLSX from "xlsx";

export function downloadExcel(state: AppState) {
  let totalIn = 0;
  let totalOut = 0;
  for (const tx of state.transactions) {
    if (tx.type === "in") totalIn += tx.amount;
    if (tx.type === "out") totalOut += tx.amount;
  }

  const rows = state.transactions.map((tx) => {
    const acc = state.accounts.find((a) => a.id === tx.accountId)?.name ?? "";
    const cat = state.categories.find((c) => c.id === tx.categoryId)?.name ?? "";
    const jenis =
      tx.type === "in"
        ? "Uang masuk"
        : tx.type === "out"
          ? "Uang keluar"
          : tx.type === "transfer-in"
            ? "Transfer masuk"
            : "Transfer keluar";
    const items = tx.receipt?.items
      ?.map((i) => `${i.name} (${i.amount})`)
      .join(", ") ?? "";
    return {
      Tanggal: tx.date,
      Jenis: jenis,
      Nominal: tx.amount,
      Kategori: cat,
      Rekening: acc,
      Catatan: tx.note,
      Toko: tx.receipt?.merchant ?? "",
      Item: items,
      "Dari struk": tx.receipt ? "Dari scan struk" : "",
    };
  });

  const summary = [
    { Keterangan: "Total Pemasukan", Nominal: totalIn },
    { Keterangan: "Total Pengeluaran", Nominal: totalOut },
    { Keterangan: "Selisih (Masuk - Keluar)", Nominal: totalIn - totalOut },
    {
      Keterangan: "Total Saldo Semua Rekening",
      Nominal: state.accounts.reduce((s, a) => s + accountBalance(state, a.id), 0),
    },
    ...state.accounts.map((a) => ({
      Keterangan: `Saldo ${a.name}`,
      Nominal: accountBalance(state, a.id),
    })),
  ];

  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(rows), "Transaksi");
  XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(summary), "Ringkasan");
  XLSX.writeFile(wb, "kas-harian.xlsx");
}

export function excelHint(n: number) {
  return `File berisi ${n} transaksi. Nominal di Excel angka murni, contoh ${formatRp(10000)} jadi 10000.`;
}
