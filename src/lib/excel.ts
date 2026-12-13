import { accountBalance } from "@/lib/finance";
import { formatRp } from "@/lib/money";
import type { AppState } from "@/lib/types";
import * as XLSX from "xlsx";

export function downloadExcel(state: AppState) {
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
    return {
      Tanggal: tx.date,
      Jenis: jenis,
      Nominal: tx.amount,
      Kategori: cat,
      Rekening: acc,
      Catatan: tx.note,
      Toko: tx.receipt?.merchant ?? "",
      "Dari struk": tx.receipt ? "Ya" : "",
    };
  });

  const summary = [
    {
      Rekening: "Semua",
      Saldo: state.accounts.reduce((s, a) => s + accountBalance(state, a.id), 0),
    },
    ...state.accounts.map((a) => ({
      Rekening: a.name,
      Saldo: accountBalance(state, a.id),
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
