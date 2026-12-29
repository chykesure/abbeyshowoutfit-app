"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      onClick={() => window.print()}
      className="inline-flex items-center gap-2 rounded-lg bg-[#D4A017] px-4 py-2 text-sm font-semibold text-[#0A0A0A] transition hover:brightness-110"
    >
      <Printer size={15} /> Download / Print PDF
    </button>
  );
}
