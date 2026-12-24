"use client";

import { Card, ScreenTitle } from "@/components/ui";
import { useState } from "react";

const guideSections = [
  {
    title: "Mulai dalam 3 langkah",
    icon: "1",
    content: (
      <ol className="guide-steps">
        <li><strong>Lengkapi profil.</strong> Buka Profil untuk mengubah nama, memasang foto, dan verifikasi email bila tersedia.</li>
        <li><strong>Kenali rekeningmu.</strong> Buka menu Rekening dari Beranda atau Profil. Pilih Tunai, Bank, atau E-Wallet sesuai tempat uang disimpan.</li>
        <li><strong>Catat transaksi pertama.</strong> Tekan tombol <b>+</b> di tengah menu bawah, pilih Uang keluar atau Uang masuk, lalu simpan.</li>
      </ol>
    ),
  },
  {
    title: "Catat uang keluar",
    icon: "↗",
    content: (
      <ol className="guide-steps">
        <li>Tekan <strong>+</strong> lalu pastikan tab <strong>Uang keluar</strong> aktif.</li>
        <li>Masukkan nominal. Kamu bisa memakai tombol cepat +10rb, +20rb, dan seterusnya.</li>
        <li>Pilih <strong>Bayar dari</strong>: Tunai, bank, atau e-wallet yang dipakai membayar.</li>
        <li>Pilih kategori, tanggal, dan isi catatan bila perlu. Tekan <strong>Simpan</strong>.</li>
        <li>Jika punya bukti belanja, pilih <strong>Punya struk? Foto di sini</strong>. Cek hasil baca struk sebelum menyimpan.</li>
      </ol>
    ),
  },
  {
    title: "Catat uang masuk",
    icon: "↙",
    content: (
      <ol className="guide-steps">
        <li>Tekan <strong>+</strong>, lalu pilih tab <strong>Uang masuk</strong>.</li>
        <li>Isi nominal pemasukan, misalnya gaji, bonus, penjualan, atau pengembalian dana.</li>
        <li>Pilih <strong>Uang masuk ke</strong> agar saldo bertambah pada rekening yang benar.</li>
        <li>Pilih kategori pemasukan dan simpan. Saldo rekening akan otomatis diperbarui.</li>
      </ol>
    ),
  },
  {
    title: "Rekening: Tunai, Bank, dan E-Wallet",
    icon: "¤",
    content: (
      <div className="space-y-3 text-sm leading-6 text-muted">
        <p>Rekening adalah tempat saldo disimpan. Ada tiga kelompok: <strong>Tunai</strong> untuk uang fisik, <strong>Bank</strong> untuk BCA, BRI, Mandiri, dan lainnya, serta <strong>E-Wallet</strong> untuk GoPay, OVO, DANA, dan lainnya.</p>
        <p>Di Beranda, kartu Bank atau E-Wallet hanya menunjukkan <strong>total saldo</strong>. Ketuk kartunya untuk membuka rincian tiap rekening. Nominal panjang bisa digeser ke samping tanpa keluar dari kartu.</p>
        <p>Jangan membuat saldo manual dari halaman Rekening. Catat uang masuk/keluar melalui Catat Cepat supaya saldo dan riwayat tetap cocok.</p>
      </div>
    ),
  },
  {
    title: "Kategori dan anggaran",
    icon: "◎",
    content: (
      <div className="space-y-3 text-sm leading-6 text-muted">
        <p><strong>Kategori</strong> menjawab “uang ini untuk apa?”, misalnya Makanan, Belanja, Gaji, atau Tagihan. Tambah kategori dari Profil → Kategori. Kategori “Lainnya” selalu berada paling bawah.</p>
        <p><strong>Anggaran</strong> menjawab “maksimal boleh berapa?”. Buat limit per kategori untuk bulan berjalan. Saat pengeluaran tercatat, progres anggaran akan ikut berubah.</p>
        <p>Contoh: buat kategori Makan, lalu pasang anggaran Rp1.500.000. Setiap transaksi kategori Makan akan dihitung terhadap batas tersebut.</p>
      </div>
    ),
  },
  {
    title: "Beranda, Riwayat, dan Laporan",
    icon: "≡",
    content: (
      <div className="space-y-3 text-sm leading-6 text-muted">
        <p><strong>Beranda</strong> berisi total saldo, ringkasan kas hari ini, rekening, dan lima transaksi terakhir. Tekan <strong>Lihat semua transaksi</strong> untuk membuka Riwayat.</p>
        <p><strong>Riwayat</strong> dipakai untuk mencari transaksi lama dan menyaring berdasarkan jenis, tanggal, atau kategori.</p>
        <p><strong>Laporan</strong> menampilkan ringkasan pemasukan, pengeluaran, dan grafik. Dari Profil kamu juga dapat memakai <strong>Export Excel</strong> untuk mengunduh data.</p>
      </div>
    ),
  },
  {
    title: "Keamanan, PIN, dan notifikasi",
    icon: "⌑",
    content: (
      <div className="space-y-3 text-sm leading-6 text-muted">
        <p>Di Profil → Akun & keamanan, aktifkan PIN 4–6 digit agar aplikasi meminta PIN saat dibuka lagi. Gunakan PIN yang tidak mudah ditebak.</p>
        <p>Untuk mengganti atau mematikan PIN, masukkan PIN lama terlebih dahulu. Jika lupa PIN, buka pilihan <strong>Lupa PIN?</strong> pada layar kunci. Pemulihan melalui email/SMS masih bertanda <strong>Segera hadir</strong> sampai layanan OTP diaktifkan.</p>
        <p>Pengingat harian dapat diaktifkan dari Akun & keamanan. Ikon lonceng di Beranda adalah tempat informasi dan pengingat aplikasi ditampilkan.</p>
      </div>
    ),
  },
  {
    title: "Fitur tambahan dan statusnya",
    icon: "…",
    content: (
      <ul className="guide-steps">
        <li><strong>Scan struk:</strong> tersedia untuk mencatat pengeluaran dari foto struk.</li>
        <li><strong>Hutang, tabungan, langganan:</strong> tersedia dari Menu fitur di Beranda untuk pencatatan yang lebih spesifik.</li>
        <li><strong>Login nomor HP, OTP SMS, dan pemulihan PIN:</strong> sedang disiapkan. Jangan mengandalkan fitur ini sebelum label “Segera hadir” hilang.</li>
      </ul>
    ),
  },
];

export default function PanduanPage() {
  const [open, setOpen] = useState<number | null>(0);

  return (
    <div className="space-y-4">
      <ScreenTitle title="Panduan Pemakaian Aplikasi" subtitle="Mulai kelola keuanganmu dengan lebih tenang" back />
      <Card className="border border-teal/15 bg-teal/5 p-4">
        <p className="text-sm font-semibold text-navy">Belum tahu mulai dari mana?</p>
        <p className="mt-1 text-sm leading-5 text-muted">Ikuti bagian pertama, lalu catat pemasukan atau pengeluaran setiap kali terjadi. Tidak perlu menunggu semuanya sempurna.</p>
      </Card>
      <div className="space-y-2">
        {guideSections.map((section, index) => {
          const expanded = open === index;
          return (
            <Card key={section.title} className="overflow-hidden p-0">
              <button
                type="button"
                onClick={() => setOpen(expanded ? null : index)}
                aria-expanded={expanded}
                className="flex w-full items-center gap-3 px-4 py-3.5 text-left active:bg-cream-2"
              >
                <span className="guide-icon" aria-hidden>{section.icon}</span>
                <span className="min-w-0 flex-1 text-sm font-semibold text-navy">{section.title}</span>
                <span className={`shrink-0 text-muted transition-transform ${expanded ? "rotate-180" : ""}`} aria-hidden>⌄</span>
              </button>
              {expanded ? <div className="border-t border-line px-4 py-4">{section.content}</div> : null}
            </Card>
          );
        })}
      </div>
      <p className="px-2 pb-2 text-center text-xs leading-5 text-muted">Butuh bantuan lebih lanjut? Periksa halaman ini lagi setelah pembaruan aplikasi karena panduan akan ikut diperbarui.</p>
    </div>
  );
}
