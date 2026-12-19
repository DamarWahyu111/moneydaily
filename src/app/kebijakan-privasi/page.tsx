import Link from "next/link";
import { privacyPoints } from "@/lib/privacy-policy";

export default function KebijakanPrivasiPage() {
  return <main className="auth-page py-8"><article className="auth-card prose-copy"><Link href="/daftar" className="auth-brand">Kas Harian</Link><h1 className="auth-title mt-7">Kebijakan Privasi</h1><p>Terakhir diperbarui: 13 Desember 2026</p><ol className="privacy-list">{privacyPoints.map(([title, text], index) => <li key={title}><strong>{index + 1}. {title}</strong><span>{text}</span></li>)}</ol><Link href="/daftar" className="auth-link mt-6 inline-block font-semibold">Kembali ke pendaftaran</Link></article></main>;
}
