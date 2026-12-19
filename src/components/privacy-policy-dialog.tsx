"use client";

import { privacyPoints } from "@/lib/privacy-policy";
import { useEffect } from "react";

export function PrivacyPolicyDialog({ open, onClose }: { open: boolean; onClose: () => void }) {
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  return <div className="fixed inset-0 z-50 flex items-end justify-center bg-navy/45 p-3 sm:items-center" role="presentation" onMouseDown={onClose}>
    <section role="dialog" aria-modal="true" aria-labelledby="privacy-dialog-title" className="max-h-[84dvh] w-full max-w-[430px] overflow-y-auto rounded-[24px] bg-white p-5 shadow-2xl" onMouseDown={(event) => event.stopPropagation()}>
      <div className="flex items-start justify-between gap-4"><div><p className="section-kicker">Kas Harian</p><h2 id="privacy-dialog-title" className="mt-1 text-xl font-semibold text-navy">Kebijakan Privasi</h2><p className="mt-1 text-xs text-muted">Terakhir diperbarui: 13 Desember 2026</p></div><button type="button" onClick={onClose} className="icon-action" aria-label="Tutup kebijakan privasi">×</button></div>
      <ol className="privacy-list">{privacyPoints.map(([title, text], index) => <li key={title}><strong>{index + 1}. {title}</strong><span>{text}</span></li>)}</ol>
      <button type="button" onClick={onClose} className="mt-5 h-11 w-full rounded-full bg-brown px-5 text-sm font-medium text-white">Saya mengerti</button>
    </section>
  </div>;
}
