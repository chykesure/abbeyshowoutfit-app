"use client";

import { useEffect, useState } from "react";
import { formatNaira, COMPANY } from "@/lib/utils";
import BankDetails from "@/components/BankDetails";
import PaymentClaimForm from "@/components/PaymentClaimForm";
import { Scissors, Ruler, Landmark, CheckCircle2, Loader2 } from "lucide-react";

type Result = {
  orderNo: string; type: string; status: string; total: number; amountPaid: number; paymentStatus: string;
  deliveryDate: string | null; createdAt: string; branch: string; customerName: string;
  items: Array<{ name: string; qty: number; size?: string | null; color?: string | null; price: number }>;
  payments: Array<{ amount: number; method: string; status: string; createdAt: string; reference?: string | null }>;
  stages: Array<{ stage: string; status: string; tailor: string | null; startedAt: string | null; completedAt: string | null }>;
};

const STAGE_ORDER = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"];

export default function TrackClient({ initialOrder }: { initialOrder?: string }) {
  const [orderNo, setOrderNo] = useState(initialOrder ?? "");
  const [contact, setContact] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);

  const lookup = async (ono?: string) => {
    const on = ono ?? orderNo;
    if (!on || !contact) {
      setError("Enter both your order number and the email/phone you used.");
      return;
    }
    setLoading(true); setError(null); setResult(null);
    try {
      const res = await fetch("/api/track", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderNo: on, contact }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error);
      setResult(data.order);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Lookup failed");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialOrder) setOrderNo(initialOrder);
  }, [initialOrder]);

  const balance = result ? result.total - result.amountPaid : 0;
  const currentStageIdx = result ? result.stages.findIndex((s) => s.status !== "COMPLETED") : -1;
  // Count production stages whose latest task is completed; Ready/Delivered = pipeline complete = 100%
  const completedStages = result
    ? STAGE_ORDER.filter((stage) => {
        const rows = result.stages.filter((s) => s.stage === stage);
        const latest = rows[rows.length - 1]; // tasks arrive ordered oldest -> newest
        return latest?.status === "COMPLETED";
      }).length
    : 0;
  const progressPct = !result
    ? 0
    : result.status === "DELIVERED" || result.status === "READY" || completedStages === STAGE_ORDER.length
      ? 100
      : result.stages.length === 0
        ? 8
        : Math.max(8, Math.round((completedStages / STAGE_ORDER.length) * 100));

  return (
    <div className="bg-ink-900">
      <div className="border-b border-white/10 bg-ink-950 py-14 pattern-bg">
        <div className="container-lux text-center">
          <p className="kicker">Order Tracking</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ivory">Where Is My <span className="gold-text">Outfit?</span></h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/55">Enter your tracking number (e.g. ASO-2603-0012) with the email or phone number you ordered with.</p>
        </div>
      </div>

      <div className="container-lux max-w-4xl py-10">
        {/* lookup card */}
        <div className="card p-6">
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="sm:col-span-1">
              <label className="label">Order / Tracking Number</label>
              <input className="input font-mono" placeholder="ASO-2603-0012" value={orderNo} onChange={(e) => setOrderNo(e.target.value.toUpperCase())} />
            </div>
            <div className="sm:col-span-1">
              <label className="label">Email Or Phone Used</label>
              <input className="input" placeholder="you@email.com or +234..." value={contact} onChange={(e) => setContact(e.target.value)} onKeyDown={(e) => e.key === "Enter" && lookup()} />
            </div>
            <div className="flex items-end sm:col-span-1">
              <button onClick={() => lookup()} disabled={loading} className="btn-gold w-full py-3">
                {loading ? <Loader2 size={16} className="animate-spin" /> : <><Scissors size={15} /> Find My Outfit</>}
              </button>
            </div>
          </div>
          {error && <p className="mt-3 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
        </div>

        {/* result */}
        {result && (
          <div className="mt-8 space-y-6">
            <div className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-xl font-bold tracking-wide text-gold-400">{result.orderNo}</p>
                  <p className="mt-1 text-xs text-white/50">{result.type === "CUSTOM" ? "Bespoke tailoring" : "Ready-made order"} · {result.branch} · placed {new Date(result.createdAt).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</p>
                </div>
                <span className="badge border border-gold-500/40 bg-gold-500/10 text-gold-300">{result.status.replace("_", " ")}</span>
              </div>

              {/* production pipeline (bespoke) or delivery pipeline (ready-made) */}
              <div className="mt-6">
                {result.stages.length > 0 ? (
                  <>
                    <div className="flex items-center justify-between text-xs text-white/50"><span>Production pipeline</span><span>{progressPct}%</span></div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink-700">
                      <div className="h-full rounded-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-300 transition-all" style={{ width: `${Math.max(progressPct, 4)}%` }} />
                    </div>
                    <div className="mt-4 grid grid-cols-5 gap-2">
                      {STAGE_ORDER.map((stage, idx) => {
                        const st = result.stages.find((s) => s.stage === stage);
                        const done = st?.status === "COMPLETED";
                        const active = idx === currentStageIdx && st?.status === "IN_PROGRESS";
                        return (
                          <div key={stage} className={`rounded-lg border p-2.5 text-center text-[10px] font-semibold uppercase tracking-wide ${done ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : active ? "border-gold-500 bg-gold-500/20 text-gold-200" : "border-white/10 bg-ink-800 text-white/35"}`}>
                            {done ? "✓ " : ""}{stage.replace("_", " ")}
                          </div>
                        );
                      })}
                    </div>
                    {result.stages.some((s) => s.tailor) && (
                      <p className="mt-2 text-xs text-white/45">Currently handled by: <span className="text-gold-300">{result.stages.find((s) => s.tailor)?.tailor}</span></p>
                    )}
                    {progressPct === 100 && result.status !== "DELIVERED" && (
                      <p className="mt-3 flex items-center gap-2 rounded-lg border border-gold-500/30 bg-gold-500/10 px-3 py-2 text-xs font-semibold text-gold-300">
                        <CheckCircle2 size={14} /> 100% — your outfit is fully ready. Kindly pick it up at the showroom or await dispatch.
                      </p>
                    )}
                  </>
                ) : (
                  <>
                    <div className="flex items-center justify-between text-xs text-white/50"><span>Delivery pipeline</span><span>{result.status === "DELIVERED" ? "Delivered" : result.status === "READY" ? "Ready for dispatch" : result.status === "PENDING" ? "Awaiting payment confirmation" : "Preparing your outfit"}</span></div>
                    <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-ink-700">
                      <div className="h-full rounded-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-300 transition-all" style={{ width: `${result.status === "DELIVERED" ? 100 : result.status === "READY" ? 75 : result.status === "PENDING" ? 15 : 45}%` }} />
                    </div>
                    <div className="mt-4 grid grid-cols-4 gap-2">
                      {["Order Placed", "Payment Confirmed", "Ready For Dispatch", "Delivered"].map((label, idx) => {
                        const stepIdx = result.status === "PENDING" ? 0 : result.status === "CONFIRMED" || result.status === "IN_PRODUCTION" || result.status === "QUALITY_CHECK" ? 1 : result.status === "READY" ? 2 : result.status === "DELIVERED" ? 3 : 0;
                        const done = idx < stepIdx;
                        const active = idx === stepIdx;
                        return (
                          <div key={label} className={`rounded-lg border p-2.5 text-center text-[10px] font-semibold uppercase tracking-wide ${done ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : active ? "border-gold-500 bg-gold-500/20 text-gold-200" : "border-white/10 bg-ink-800 text-white/35"}`}>
                            {done ? "✓ " : ""}{label}
                          </div>
                        );
                      })}
                    </div>
                  </>
                )}
                {result.deliveryDate && (
                  <p className="mt-1.5 text-xs text-white/45">Estimated delivery: <span className="text-ivory/80">{new Date(result.deliveryDate).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })}</span></p>
                )}
              </div>
            </div>

            {/* items + payment */}
            <div className="grid gap-6 md:grid-cols-2">
              <div className="card p-6">
                <h3 className="mb-4 font-serif text-lg font-bold text-ivory">Items On This Order</h3>
                <ul className="space-y-2.5 text-sm text-white/70">
                  {result.items.map((i, idx) => (
                    <li key={idx} className="flex justify-between gap-3 border-b border-white/5 pb-2.5 last:border-0">
                      <span>{i.name} <span className="text-white/35">×{i.qty}{i.size ? ` · ${i.size}` : ""}</span></span>
                      <span>{formatNaira(i.price * i.qty)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex justify-between font-serif text-lg font-bold"><span className="text-ivory">Total</span><span className="text-gold-400">{formatNaira(result.total)}</span></div>
              </div>

              <div className="card p-6">
                <h3 className="mb-4 flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Landmark size={17} className="text-gold-400" /> Payments</h3>
                {result.payments.length === 0 ? (
                  <div className="rounded-lg border border-gold-500/30 bg-ink-800 p-4 text-sm text-white/65">
                    <p className="font-semibold text-gold-400">Awaiting your transfer</p>
                    <div className="mt-2 text-xs">
                      <p>Amount: <span className="font-bold text-ivory">{formatNaira(result.total)}</span></p>
                      <p className="text-white/40">Use your order number {result.orderNo} as the transfer narration.</p>
                    </div>
                    <div className="mt-3">
                      <BankDetails amount={formatNaira(result.total)} orderNo={result.orderNo} compact />
                    </div>
                  </div>
                ) : (
                  <ul className="space-y-3 text-sm">
                    {result.payments.map((p, idx) => (
                      <li key={idx} className="flex items-center justify-between gap-3 border-b border-white/5 pb-3 last:border-0">
                        <div>
                          <p className="text-ivory/85">{formatNaira(p.amount)} <span className="text-xs text-white/40">· {p.method.replace("_", " ")}</span></p>
                          <p className="text-xs text-white/40">{p.reference ?? ""} · {new Date(p.createdAt).toLocaleDateString("en-GB")}</p>
                        </div>
                        <span className={`badge ${p.status === "CONFIRMED" ? "bg-gold-500/15 text-gold-300" : "bg-royal-500/15 text-royal-400"}`}>{p.status}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="mt-4 flex justify-between text-sm">
                  <span className="text-white/60">Outstanding balance</span>
                  <span className={balance <= 0 ? "font-bold text-gold-400" : "font-bold text-royal-400"}>{balance <= 0 ? "Fully settled" : formatNaira(balance)}</span>
                </div>
                {balance > 0 && !result.payments.some((p) => p.status === "PENDING") && !["CANCELLED", "DELIVERED"].includes(result.status) && (
                  <div className="mt-2">
                    <PaymentClaimForm orderNo={result.orderNo} balance={balance} defaultEmail={contact} compact />
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {!result && !error && (
          <div className="mt-10 flex items-center justify-center gap-2 text-xs text-white/40">
            <CheckCircle2 size={14} className="text-gold-500" /> Your data is private, only the order owner can view these details.
          </div>
        )}
      </div>
    </div>
  );
}
