"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Pencil, Loader2, CheckCircle2 } from "lucide-react";
import { Modal } from "../../CrudUi";

type OrderLite = {
  id: string; deliveryDate: string | null; priority: string; quotationPrice: number | null; notes: string | null;
};

export function EditOrderButton({ order, canEdit }: { order: OrderLite; canEdit: boolean }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [form, setForm] = useState({
    deliveryDate: order.deliveryDate ? new Date(order.deliveryDate).toISOString().slice(0, 10) : "",
    priority: order.priority,
    quotationPrice: order.quotationPrice != null ? String(order.quotationPrice) : "",
    notes: order.notes ?? "",
  });

  const save = async () => {
    setBusy(true); setMsg(null);
    try {
      const res = await fetch(`/api/orders/${order.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          deliveryDate: form.deliveryDate || undefined,
          priority: form.priority,
          quotationPrice: form.quotationPrice,
          notes: form.notes,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setMsg("Order details updated");
      router.refresh();
      setTimeout(() => setOpen(false), 700);
    } catch (err) {
      setMsg(err instanceof Error ? err.message : "Could not save");
    } finally {
      setBusy(false);
    }
  };

  if (!canEdit) return null;
  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-dark btn-sm w-full border border-white/10 inline-flex items-center justify-center gap-1.5">
        <Pencil size={13} /> Edit Details (date, price, notes)
      </button>
      <Modal open={open} onClose={() => setOpen(false)} title="Edit Order Details">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Delivery Date</label><input className="input" type="date" value={form.deliveryDate} onChange={(e) => setForm({ ...form, deliveryDate: e.target.value })} /></div>
          <div><label className="label">Priority</label><select className="input" value={form.priority} onChange={(e) => setForm({ ...form, priority: e.target.value })}><option value="NORMAL">Normal</option><option value="EXPRESS">Express</option></select></div>
          <div><label className="label">Quotation (₦)</label><input className="input" inputMode="decimal" value={form.quotationPrice} onChange={(e) => setForm({ ...form, quotationPrice: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Internal Notes</label><textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <p className="mt-3 text-[11px] text-white/40">Changing the delivery date instantly updates the production deadline and the delivery reminder engine.</p>
        <div className="mt-4 flex items-center gap-3">
          <button onClick={save} disabled={busy} className="btn-gold btn-sm inline-flex items-center gap-1.5 disabled:opacity-40">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <CheckCircle2 size={13} />} Save changes
          </button>
          {msg && <span className="text-xs text-emerald-400">{msg}</span>}
        </div>
      </Modal>
    </>
  );
}
