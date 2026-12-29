"use client";

import { useState } from "react";
import { BadgeCheck, Loader2, Landmark } from "lucide-react";
import { formatNaira } from "@/lib/utils";

type Props = {
  orderNo: string;
  balance: number;
  defaultEmail?: string;
  /** compact = inline card used in portal lists */
  compact?: boolean;
};

/** Customer clicks "I Have Paid" and records the transfer for staff to verify. */
export default function PaymentClaimForm({ orderNo, balance, defaultEmail, compact = false }: Props) {
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState(defaultEmail ?? "");
  const [amount, setAmount] = useState(String(Math.max(0, Math.round(balance))));
  const [reference, setReference] = useState("");
  const [bankName, setBankName] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!email.trim()) {
      setError("Enter the email or phone you used at checkout, so we can match your order.");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/orders/claim-payment", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNo, contact: email.trim(), amount: parseFloat(amount), reference: reference.trim(), bankName: bankName.trim(), method: "BANK_TRANSFER" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not record your payment");
      setDone(data.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Could not record your payment");
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <div className="mt-3 flex items-start gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-3 text-sm text-emerald-300">
        <BadgeCheck size={16} className="mt-0.5 shrink-0" />
        <span>{done}</span>
      </div>
    );
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className={compact ? "inline-flex items-center gap-1.5 rounded-lg border border-gold-500/50 bg-gold-500/10 px-3 py-1.5 text-xs font-semibold text-gold-300 transition hover:bg-gold-500/20" : "btn-gold mt-4 inline-flex items-center gap-2 px-5 py-2.5"}
      >
        <Landmark size={compact ? 13 : 15} /> I Have Paid{compact ? "" : " — Notify The House"}
      </button>
    );
  }

  return (
    <div className={compact ? "mt-3 rounded-lg border border-gold-500/30 bg-ink-850 p-4" : "mt-4 rounded-xl border border-gold-500/30 bg-ink-850 p-5"}>
      <p className="text-sm font-semibold text-ivory">Acknowledge Your Transfer</p>
      <p className="mt-1 text-xs leading-relaxed text-white/50">
        Tell us you have paid into ABBEYSHOW OUTFIT · Zenith Bank · 1213661569. Our accounts team verifies and confirms, then your order starts moving.
      </p>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        <div className={compact ? "" : "sm:col-span-2"}>
          <label className="label">Email Or Phone Used At Checkout *</label>
          <input className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@email.com or +234..." />
        </div>
        <div>
          <label className="label">Amount Transferred (₦) * <span className="text-white/35">· balance {formatNaira(balance)}</span></label>
          <input type="number" className="input" value={amount} onChange={(e) => setAmount(e.target.value)} min={1} max={Math.round(balance)} />
        </div>
        <div>
          <label className="label">Bank You Transferred From</label>
          <input className="input" value={bankName} onChange={(e) => setBankName(e.target.value)} placeholder="e.g. GTB, Opay, Access" />
        </div>
        <div className="sm:col-span-2">
          <label className="label">Transfer Reference / Narration</label>
          <input className="input" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="From your bank receipt (optional but helpful)" />
        </div>
      </div>
      {error && <p className="mt-2.5 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
      <div className="mt-3.5 flex flex-wrap gap-2.5">
        <button onClick={submit} disabled={loading} className="btn-gold inline-flex items-center gap-2 px-5 py-2.5 text-sm">
          {loading ? <Loader2 size={15} className="animate-spin" /> : <BadgeCheck size={15} />} Submit — Under Review
        </button>
        <button onClick={() => setOpen(false)} className="btn-ghost px-4 py-2.5 text-sm">Cancel</button>
      </div>
    </div>
  );
}
