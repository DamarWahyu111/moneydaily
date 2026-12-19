import { Card } from "@/components/ui";
import Link from "next/link";

export default function LupaSandiPage() {
  return (
    <main className="mx-auto flex min-h-dvh w-full max-w-[430px] flex-col justify-center px-5 py-10">
      <div className="mb-6">
        <p className="text-xs font-medium uppercase tracking-wider text-teal">
          Kas Harian
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-navy">
          Reset kata sandi
        </h1>
      </div>

      <Card className="space-y-4 p-6 text-center">
        <span className="inline-block rounded-full bg-amber/20 px-3 py-1 text-xs font-medium text-navy">
          Coming soon
        </span>
        <h2 className="text-lg font-semibold text-navy">
          Reset sandi via email sedang disiapkan
        </h2>
        <p className="text-sm text-muted">
          Fitur kirim kode reset kata sandi ke Gmail akan segera hadir setelah
          domain email aktif. Jika sudah masuk, kamu tetap bisa ganti kata sandi
          di menu <strong>Saya → Akun &amp; keamanan</strong>.
        </p>
        <div className="pt-2">
          <Link
            href="/masuk"
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brown px-5 text-sm font-medium text-white"
          >
            Kembali masuk
          </Link>
        </div>
      </Card>
    </main>
  );
}
