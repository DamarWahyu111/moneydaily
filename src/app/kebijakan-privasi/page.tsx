import Link from "next/link";

const privacyPoints = [
  ["Data yang dikumpulkan", "Kami mengumpulkan nama, alamat email, serta data transaksi yang kamu masukkan ke aplikasi."],
  ["Tujuan penggunaan", "Data digunakan untuk membuat akun, menyediakan pencatatan keuangan, dan menjaga aplikasi tetap berfungsi."],
  ["Data transaksi", "Catatan pemasukan, pengeluaran, kategori, dan anggaran hanya digunakan untuk menampilkan informasi di akunmu."],
  ["Kata sandi", "Kata sandi disimpan dalam bentuk hash, bukan sebagai teks biasa. Jangan pernah membagikan kata sandi kepada siapa pun."],
  ["Keamanan akun", "Kami menerapkan pengamanan teknis yang wajar, tetapi kamu tetap perlu memakai kata sandi kuat dan menjaga perangkatmu."],
  ["Pembagian data", "Kami tidak menjual, menyewakan, atau memperdagangkan data pribadi kamu kepada pihak lain."],
  ["Penyedia layanan", "Layanan pendukung yang diperlukan untuk menjalankan aplikasi dapat memproses data secara terbatas sesuai fungsinya."],
  ["Penyimpanan data", "Data disimpan selama akunmu aktif atau selama diperlukan untuk menyediakan layanan dan memenuhi kewajiban yang berlaku."],
  ["Hak kamu", "Kamu dapat meminta akses, pembaruan, atau penghapusan data akun melalui pengelola aplikasi."],
  ["Cookie dan sesi", "Kami menggunakan sesi yang diperlukan agar kamu tetap masuk dan akunmu terlindungi saat menggunakan aplikasi."],
  ["Perubahan kebijakan", "Kebijakan ini dapat diperbarui. Tanggal pembaruan terbaru akan ditampilkan pada halaman ini."],
  ["Kontak", "Jika memiliki pertanyaan tentang privasi atau data akun, hubungi pengelola aplikasi untuk mendapatkan bantuan."],
];

export default function KebijakanPrivasiPage() {
  return <main className="auth-page py-8"><article className="auth-card prose-copy"><Link href="/daftar" className="auth-brand">Kas Harian</Link><h1 className="auth-title mt-7">Kebijakan Privasi</h1><p>Terakhir diperbarui: 13 Desember 2026</p><ol className="privacy-list">{privacyPoints.map(([title, text], index) => <li key={title}><strong>{index + 1}. {title}</strong><span>{text}</span></li>)}</ol><Link href="/daftar" className="auth-link mt-6 inline-block font-semibold">Kembali ke pendaftaran</Link></article></main>;
}
