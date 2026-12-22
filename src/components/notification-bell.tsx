"use client";

import { useState } from "react";

export function NotificationBell() {
  const [open, setOpen] = useState(false);

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-label="Notifikasi"
        aria-expanded={open}
        className="grid h-10 w-10 place-items-center rounded-full border border-line bg-white text-muted shadow-card transition-colors active:bg-cream-2"
      >
        <BellIcon />
      </button>
      {open ? (
        <div className="absolute right-0 top-12 z-30 w-72 rounded-2xl border border-line bg-white p-4 shadow-card">
          <div className="flex items-center justify-between">
            <p className="text-sm font-semibold text-navy">Notifikasi</p>
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Tutup notifikasi"
              className="text-sm text-muted"
            >
              ×
            </button>
          </div>
          <div className="mt-4 rounded-xl bg-cream-2 px-3 py-4 text-center">
            <p className="text-sm font-medium text-navy">Belum ada notifikasi</p>
            <p className="mt-1 text-xs leading-5 text-muted">
              Pengingat catatan dan informasi akun akan tampil di sini.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );
}

function BellIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden>
      <path d="M18 10a6 6 0 1 0-12 0c0 7-3 7-3 9h18c0-2-3-2-3-9Z" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M10 22h4" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
    </svg>
  );
}
