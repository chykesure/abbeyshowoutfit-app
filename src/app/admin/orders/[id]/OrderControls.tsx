"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatNaira, cx } from "@/lib/utils";
import { Loader2, Check, X, Landmark } from "lucide-react";

type Payment = { id: string; amount: number; method: string; reference: string | null; status: string; proofNote: string | null; createdAt: string };

export function PaymentConfirmRow({ orderId, payment }: { orderId: string; payment: Payment }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const act = async (status: "CONFIRMED" | "REJECTED") => {
    setBusy(true);
    await fetch(`/api/payments/${payment.id}/confirm`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <div className="flex items-center gap-2">
      <button onClick={() => act("CONFIRMED")} disabled={busy} className="btn-gold btn-sm"><Check size={12} /> Confirm</button>
      <button onClick={() => act("REJECTED")} disabled={busy} className="btn-dark btn-sm text-royal-400"><X size={12} /> Reject</button>
    </div>
  );
}

const STATUSES = ["PENDING", "CONFIRMED", "IN_PRODUCTION", "QUALITY_CHECK", "READY", "DELIVERED", "CANCELLED"];

export function OrderStatusControl({ orderId, current }: { orderId: string; current: string }) {
  const router = useRouter();
  const [value, setValue] = useState(current);
  const [busy, setBusy] = useState(false);

  const update = async (status: string) => {
    setBusy(true);
    await fetch(`/api/orders/${orderId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <select value={value} disabled={busy} onChange={(e) => { setValue(e.target.value); update(e.target.value); }}
      className="input max-w-52 py-2 text-xs">
      {STATUSES.map((s) => <option key={s} value={s}>{s.replace("_", " ")}</option>)}
    </select>
  );
}

export function RecordPaymentForm({ orderId, balance }: { orderId: string; balance: number }) {
  const router = useRouter();
  const [amount, setAmount] = useState(String(balance));
  const [method, setMethod] = useState("CASH");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true); setMsg(null);
    const res = await fetch(`/api/orders/${orderId}/payments`, {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ amount: parseFloat(amount), method, reference, status: "CONFIRMED" }),
    });
    setBusy(false);
    if (res.ok) { setMsg("Payment recorded"); router.refresh(); }
    else setMsg("Failed");
  };

  return (
    <div className="space-y-3">
      <div className="grid grid-cols-3 gap-2">
        <input className="input py-2 text-sm" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="Amount" />
        <select className="input py-2 text-sm" value={method} onChange={(e) => setMethod(e.target.value)}>
          <option value="CASH">Cash</option><option value="POS">POS</option><option value="BANK_TRANSFER">Transfer</option>
        </select>
        <input className="input py-2 text-sm" value={reference} onChange={(e) => setReference(e.target.value)} placeholder="Reference (opt.)" />
      </div>
      <button onClick={submit} disabled={busy || !amount} className="btn-gold btn-sm w-full">
        {busy ? <Loader2 size={13} className="animate-spin" /> : <><Landmark size={13} /> Record {formatNaira(parseFloat(amount) || 0)}</>}
      </button>
      {msg && <p className="text-xs text-gold-300">{msg}</p>}
    </div>
  );
}

export function AssignTailorSelect({ taskId, tailors, current }: { taskId: string; tailors: Array<{ id: string; name: string }>; current: string | null }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [value, setValue] = useState(current ?? "");

  const update = async (tailorId: string) => {
    setBusy(true);
    await fetch(`/api/production/${taskId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ tailorId }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <select value={value} disabled={busy} onChange={(e) => update(e.target.value)} className="input max-w-44 py-1.5 text-xs">
      <option value="">Select a tailor</option>
      {tailors.map((t) => <option key={t.id} value={t.id}>{t.name}</option>)}
    </select>
  );
}
