import { Card, ScreenTitle } from "@/components/ui";
import Link from "next/link";

export default function ScanPage() {
  return (
    <div>
      <ScreenTitle
        title="Scan struk"
        subtitle="Foto struk lalu cek otomatis"
        back
      />
      <Card className="space-y-3 text-center py-8">
        <span className="inline-block rounded-full bg-amber/20 px-3 py-1 text-xs font-medium text-navy">
          Coming soon
        </span>
        <h2 className="text-lg font-semibold text-navy">
          Scan struk sedang disiapkan
        </h2>
        <p className="text-sm text-muted">
          Fitur baca foto struk otomatis akan segera hadir. Sementara catat
          pengeluaran lewat Catat cepat dulu ya.
        </p>
        <div className="pt-2">
          <Link
            href="/catat"
            className="inline-flex h-12 w-full items-center justify-center rounded-full bg-brown px-5 text-sm font-medium text-white"
          >
            Catat cepat sekarang
          </Link>
        </div>
      </Card>
    </div>
  );
}
