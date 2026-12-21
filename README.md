# Kas Harian (`moneydaily`)

Aplikasi pencatat keuangan harian **mobile-first** yang ringan, cepat, dan mudah dipahami — dibangun dengan **Next.js 16 + TypeScript + Tailwind CSS**, **Neon (Postgres, Object Storage, Realtime)**, **Gemini AI (Scan Struk)**, dan **Capacitor (Android & iOS)**.

---

## Link Aplikasi (Live & Install di HP)

Buka langsung lewat browser HP untuk memakai atau memasangnya sebagai aplikasi:

- **Web / PWA:** https://moneydaily.vercel.app

### Cara Pasang di HP (Tanpa Play Store / App Store)

#### Android (Chrome)
1. Buka **https://moneydaily.vercel.app** di Google Chrome.
2. Tekan menu **`⋮`** (pojok kanan atas) → pilih **Install app** / **Tambahkan ke layar utama**.
3. Aplikasi **Kas Harian** akan terpasang di layar utama dan berjalan layar penuh.

#### iPhone / iOS (Safari)
1. Buka **https://moneydaily.vercel.app** di Safari.
2. Tekan tombol **Share** (ikon kotak + panah ke atas).
3. Pilih **Add to Home Screen** (*Tambah ke Layar Utama*).

---

## Fitur Utama

1. **Dashboard Saldo** — total saldo semua rekening, ringkasan pemasukan/pengeluaran/sisa **bulan ini** & **hari ini**, saldo per kelompok rekening, grafik arus kas 7 hari, insight singkat, dan pengingat otomatis.
2. **Catat Cepat (Uang Masuk & Keluar)** — input nominal besar, tombol cepat (`+10rb`, `+20rb`, `+50rb`, `+100rb`), pemilih rekening custom dengan logo & saldo, dan toast **Urungkan (5 detik)**.
3. **Scan Struk AI (Kamera Langsung & Galeri)** — buka kamera langsung di aplikasi atau pilih foto galeri; dibaca otomatis oleh **Gemini (`gemini-3.5-flash-lite`)** menjadi draf toko, tanggal, total, dan item; foto struk tersimpan di **Neon Object Storage**.
4. **Multi Rekening + Saldo Awal** — Tunai, Bank, dan E-Wallet lengkap dengan opsi isi saldo awal saat membuat rekening baru.
5. **Kategori Custom** — kategori pemasukan dan pengeluaran yang bisa ditambah/hapus sesuai kebutuhan.
6. **Riwayat & Filter Lengkap** — pencarian catatan/toko, filter jenis, kategori, dan rentang tanggal (**Hari ini**, **7 hari**, **Bulan ini**, **Pilih tanggal**, **Semua waktu**) dengan pagination 20 baris.
7. **Transfer Antar Rekening** — pindah saldo antar rekening tanpa tercatat sebagai pemasukan atau pengeluaran.
8. **Anggaran (Budget)** — batas pengeluaran bulanan per kategori lengkap dengan progress bar peringatan.
9. **Laporan & Grafik** — ringkasan **Bulanan** dan **Mingguan (7 hari)** dengan grafik arus kas dan breakdown per kategori.
10. **Transaksi Berulang** — otomatis mencatat gaji, cicilan, atau langganan secara **Harian**, **Mingguan**, **Bulanan**, atau **Tahunan**.
11. **Hutang & Piutang** — catat uang yang kamu pinjam / pinjamkan beserta cicilan pembayarannya.
12. **Target Tabungan** — progress bar tujuan tabungan lengkap dengan sisa target dan perkiraan waktu tercapai.
13. **Export Excel (`.xlsx`)** — unduh seluruh transaksi (termasuk toko & item struk) serta ringkasan pemasukan/pengeluaran/saldo.
14. **Offline-Lite** — catatan tetap tersimpan di antrean lokal saat sinyal terputus dan terkirim otomatis saat online kembali.
15. **Onboarding & Pengingat Harian** — panduan 3 langkah untuk pengguna baru dan notifikasi pengingat harian opsional di menu Akun.
16. **Auth Per User + Realtime** — daftar wajib `@gmail.com` dengan validasi kekuatan sandi, login dengan sesi JWT aman, profil & ganti sandi, serta sinkronisasi live **Neon Realtime**.

---

## Tech Stack

- **Frontend & Server Actions:** Next.js 16 (App Router, Turbopack), React 19, TypeScript, Tailwind CSS v4
- **Database:** Neon Serverless Postgres (`@neondatabase/serverless`) — 9 tabel relasional (`kas_users`, `kas_accounts`, `kas_categories`, `kas_transactions`, `kas_budgets`, `kas_debts`, `kas_goals`, `kas_recurring`, `kas_auth_codes`)
- **Object Storage:** Neon Object Storage (`@aws-sdk/client-s3`) untuk foto struk
- **Realtime:** Neon Realtime (`@neon/realtime`)
- **Scan Struk AI:** Google Gemini API (`gemini-3.5-flash-lite`) / fallback OpenAI (`gpt-4o-mini`)
- **Email OTP:** Resend API (`RESEND_API_KEY`)
- **Export:** SheetJS (`xlsx`)
- **Mobile Native Wrapper:** Capacitor (`@capacitor/core`, `@capacitor/android`, `@capacitor/ios`)

---

## Menjalankan di Lokal

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Salin dan isi environment variables** (`.env.local`, lihat [.env.example](.env.example)):
   - `DATABASE_URL` & `DATABASE_URL_UNPOOLED` (Neon Postgres)
   - `AUTH_SECRET` (string acak rahasia untuk JWT cookie)
   - `AWS_ACCESS_KEY_ID`, `AWS_SECRET_ACCESS_KEY`, `AWS_ENDPOINT_URL_S3`, `AWS_REGION` (Neon Object Storage)
   - `NEON_REALTIME_URL`, `NEON_REALTIME_SECRET` (Neon Realtime)
   - `GEMINI_API_KEY` (opsional, untuk scan struk otomatis)
   - `RESEND_API_KEY`, `EMAIL_FROM` (opsional, untuk kirim OTP email)
3. **Jalankan development server:**
   ```bash
   npm run dev
   ```
   Buka http://localhost:3000 di browser.

---

## Build Native APK (Android) & IPA (iOS) dengan Capacitor

1. Sinkronkan URL produksi ke project Android & iOS:
   ```powershell
   $env:CAPACITOR_SERVER_URL="https://moneydaily.vercel.app"; npm run cap:sync
   ```
2. **Android (`.apk`):**
   ```powershell
   npm run cap:android
   ```
   Buka di Android Studio → **Build → Build Bundle(s) / APK(s) → Build APK(s)**.
3. **iOS (`.ipa`):**
   ```bash
   npm run cap:ios
   ```
   Buka di Xcode (macOS) untuk build ke device atau App Store / TestFlight.
