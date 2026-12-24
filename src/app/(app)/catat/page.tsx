"use client";

import { TxForm } from "@/components/tx-form";
import { ScreenTitle } from "@/components/ui";
import Link from "next/link";
import { useState } from "react";

export default function CatatPage() {
  const [tab, setTab] = useState<"out" | "in">("out");

  return (
    <div>
      <ScreenTitle
        title="Catat cepat"
        subtitle="Isi nominal dulu. Kategori bisa belakangan."
        back
      />
      <div className="mb-4 grid grid-cols-2 rounded-full bg-cream-2 p-1">
        <button
          className={`h-10 rounded-full text-sm ${tab === "out" ? "bg-white font-medium" : "text-muted"}`}
          onClick={() => setTab("out")}
        >
          Uang keluar
        </button>
        <button
          className={`h-10 rounded-full text-sm ${tab === "in" ? "bg-white font-medium" : "text-muted"}`}
          onClick={() => setTab("in")}
        >
          Uang masuk
        </button>
      </div>
      <TxForm type={tab} />
      {tab === "out" ? (
        <Link
          href="/catat/scan"
          className="mt-6 flex h-12 items-center justify-center rounded-full border border-line text-sm font-medium text-navy"
        >
          Punya struk? Foto di sini
        </Link>
      ) : null}
    </div>
  );
}
