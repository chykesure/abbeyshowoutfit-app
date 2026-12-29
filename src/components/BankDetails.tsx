"use client";

import { useState } from "react";
import { Landmark, Copy, Check } from "lucide-react";

type Props = {
  amount?: string;
  orderNo?: string;
  compact?: boolean;
};

/** Official company bank account card, shown wherever a customer needs to pay. */
export default function BankDetails({ amount, orderNo, compact = false }: Props) {
  const [copied, setCopied] = useState<"name" | "number" | null>(null);

  const copy = async (kind: "name" | "number", value: string) => {
    try {
      await navigator.clipboard.writeText(value);
    } catch {
      // clipboard may be unavailable; the value is visible anyway
    }
    setCopied(kind);
    setTimeout(() => setCopied(null), 1800);
  };

  return (
    <div className={compact ? "rounded-lg border border-gold-500/25 bg-gold-500/5 p-4" : "rounded-xl border border-gold-500/30 bg-gold-500/5 p-5"}>
      <p className={`flex items-center gap-2 font-semibold text-ivory ${compact ? "text-sm" : "text-sm"}`}>
        <Landmark size={16} className="text-gold-400" /> Pay Into The House Account
      </p>
      <div className="mt-3 space-y-2">
        <button
          type="button"
          onClick={() => copy("number", "1213661569")}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-3.5 py-2.5 text-left transition hover:border-gold-500/40"
        >
          <span>
            <span className="block text-[10px] uppercase tracking-wider text-white/40">Account Number</span>
            <span className="font-mono text-base font-bold tracking-widest text-gold-300">1213661569</span>
          </span>
          {copied === "number" ? <Check size={16} className="text-green-400" /> : <Copy size={15} className="text-white/40" />}
        </button>
        <button
          type="button"
          onClick={() => copy("name", "ABBEYSHOW OUTFIT")}
          className="flex w-full items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-3.5 py-2.5 text-left transition hover:border-gold-500/40"
        >
          <span>
            <span className="block text-[10px] uppercase tracking-wider text-white/40">Account Name</span>
            <span className="text-sm font-semibold text-ivory">ABBEYSHOW OUTFIT</span>
          </span>
          {copied === "name" ? <Check size={16} className="text-green-400" /> : <Copy size={15} className="text-white/40" />}
        </button>
        <div className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-3.5 py-2.5">
          <span>
            <span className="block text-[10px] uppercase tracking-wider text-white/40">Bank</span>
            <span className="text-sm font-semibold text-ivory">Zenith Bank</span>
          </span>
          <span className="badge bg-gold-500/15 text-gold-300">Naira Account</span>
        </div>
        {amount ? (
          <div className="flex items-center justify-between rounded-lg border border-gold-500/30 bg-ink-800 px-3.5 py-2.5">
            <span className="text-sm text-white/60">Amount to transfer</span>
            <span className="font-serif text-lg font-bold text-gold-400">{amount}</span>
          </div>
        ) : null}
        {orderNo ? (
          <p className="pt-1 text-[11px] leading-relaxed text-white/45">
            Use your tracking number <span className="font-mono text-gold-300">{orderNo}</span> as the transfer narration, then send the receipt on WhatsApp so we confirm instantly.
          </p>
        ) : (
          <p className="pt-1 text-[11px] leading-relaxed text-white/45">After payment, send the receipt on WhatsApp or by phone and we confirm instantly.</p>
        )}
      </div>
    </div>
  );
}
