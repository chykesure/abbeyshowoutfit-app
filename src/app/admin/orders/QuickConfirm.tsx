"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, X, Loader2 } from "lucide-react";

type Props = { paymentId: string; amount: number; orderNo: string };

/** One-click confirm/reject of a customer payment claim, right on the orders list. */
export default function QuickConfirmPayment({ paymentId, amount, orderNo }: Props) {
  const router = useRouter();
  const [loading, setLoading] = useState<"confirm" | "reject" | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const act = async (status: "CONFIRMED" | "REJECTED") => {
    setLoading(status === "CONFIRMED" ? "confirm" : "reject");
    setMsg(null);
    try {
      const res = await fetch(`/api/payments/${paymentId}/confirm`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Action failed");
      setMsg(status === "CONFIRMED" ? `Confirmed ${amount.toLocaleString()} naira on ${orderNo}` : `Rejected the claim on ${orderNo}`);
      router.refresh();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Action failed");
    } finally {
      setLoading(null);
    }
  };

  if (msg) {
    return <span className="ml-2 badge bg-emerald-500/15 text-emerald-300">{msg}</span>;
  }

  return (
    <span className="ml-2 inline-flex items-center gap-1">
      <button
        onClick={() => act("CONFIRMED")}
        disabled={loading !== null}
        title={`Confirm the ${amount.toLocaleString()} naira transfer on ${orderNo}`}
        className="inline-flex items-center gap-1 rounded-md border border-emerald-500/50 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-bold text-emerald-300 transition hover:bg-emerald-500/25 disabled:opacity-50"
      >
        {loading === "confirm" ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />} CONFIRM {amount.toLocaleString()}
      </button>
      <button
        onClick={() => act("REJECTED")}
        disabled={loading !== null}
        title="Reject this payment claim"
        className="inline-flex items-center rounded-md border border-white/15 bg-ink-800 px-1.5 py-0.5 text-[10px] font-bold text-white/45 transition hover:border-royal-500/50 hover:text-royal-300 disabled:opacity-50"
      >
        {loading === "reject" ? <Loader2 size={11} className="animate-spin" /> : <X size={11} />}
      </button>
    </span>
  );
}
