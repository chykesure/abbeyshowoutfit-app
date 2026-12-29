"use client";

import { useCallback, useEffect, useState } from "react";
import { formatNaira, formatDate, cx } from "@/lib/utils";
import { Tag, Plus, Power, Trash2 } from "lucide-react";

type Coupon = {
  id: string; code: string; type: string; value: number; minSpend: number;
  expiresAt: string | null; usageLimit: number; usedCount: number; active: boolean; note: string | null;
};

export default function AdminCoupons() {
  const [coupons, setCoupons] = useState<Coupon[]>([]);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [form, setForm] = useState({ code: "", type: "PERCENT", value: "", minSpend: "", expiresAt: "", usageLimit: "", note: "" });

  const load = useCallback(async () => {
    const res = await fetch("/api/coupons");
    if (res.ok) setCoupons((await res.json()).coupons);
  }, []);

  useEffect(() => { load(); }, [load]);

  const flash = (ok: boolean, text: string) => { setMsg({ ok, text }); setTimeout(() => setMsg(null), 3500); };

  const create = async () => {
    if (!form.code || !form.value) { flash(false, "Code and value are required."); return; }
    setBusy(true);
    try {
      const res = await fetch("/api/coupons", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create coupon");
      flash(true, `Coupon ${data.coupon.code} created.`);
      setForm({ code: "", type: "PERCENT", value: "", minSpend: "", expiresAt: "", usageLimit: "", note: "" });
      load();
    } catch (e) {
      flash(false, e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const toggle = async (c: Coupon) => {
    await fetch("/api/coupons", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id, active: !c.active }) });
    load();
  };

  const remove = async (c: Coupon) => {
    if (!window.confirm(`Delete coupon ${c.code}?`)) return;
    await fetch("/api/coupons", { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ id: c.id }) });
    flash(true, `${c.code} deleted.`);
    load();
  };

  return (
    <div>
      <div>
        <p className="kicker">Marketing</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Discount <span className="gold-text">Codes</span> <Tag size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Seasonal campaigns, bridal-fair codes, loyalty giveaways. Customers enter the code in the cart and the
          discount is applied to the order with a transparent record.
        </p>
      </div>

      {msg && <p className={cx("mt-6 rounded-lg border px-3 py-2 text-xs", msg.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-royal-500/40 bg-royal-500/10 text-royal-400")}>{msg.text}</p>}

      {/* create */}
      <div className="card mt-6 p-5">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Plus size={16} className="text-gold-400" /> New code</h2>
        <div className="mt-4 grid gap-3.5 sm:grid-cols-4">
          <div><label className="label">Code *</label><input className="input" value={form.code} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} placeholder="OWAMBE2026" /></div>
          <div>
            <label className="label">Type</label>
            <select className="input" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
              <option value="PERCENT">Percent off</option>
              <option value="FIXED">Fixed amount</option>
            </select>
          </div>
          <div><label className="label">{form.type === "PERCENT" ? "Percent (1-100) *" : "Amount (₦) *"}</label><input type="number" className="input" value={form.value} onChange={(e) => setForm({ ...form, value: e.target.value })} /></div>
          <div><label className="label">Minimum spend (₦)</label><input type="number" className="input" value={form.minSpend} onChange={(e) => setForm({ ...form, minSpend: e.target.value })} /></div>
          <div><label className="label">Expires</label><input type="date" className="input" value={form.expiresAt} onChange={(e) => setForm({ ...form, expiresAt: e.target.value })} /></div>
          <div><label className="label">Usage limit (0 = ∞)</label><input type="number" className="input" value={form.usageLimit} onChange={(e) => setForm({ ...form, usageLimit: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Note</label><input className="input" value={form.note} onChange={(e) => setForm({ ...form, note: e.target.value })} placeholder="e.g. Bridal fair promo, Lagos 2026" /></div>
        </div>
        <button onClick={create} disabled={busy} className="btn-gold mt-4 px-6 py-2.5 text-sm">{busy ? "Creating..." : "Create coupon"}</button>
      </div>

      {/* list */}
      <div className="card mt-6 overflow-x-auto p-0">
        <table className="table-lux">
          <thead>
            <tr><th>Code</th><th>Discount</th><th>Min spend</th><th>Used</th><th>Expires</th><th>Status</th><th className="text-right">Actions</th></tr>
          </thead>
          <tbody>
            {coupons.length === 0 && (
              <tr><td colSpan={7} className="py-8 text-center text-sm text-white/40">No coupons yet — create the first campaign above.</td></tr>
            )}
            {coupons.map((c) => (
              <tr key={c.id}>
                <td>
                  <p className="font-mono font-bold text-gold-300">{c.code}</p>
                  {c.note && <p className="text-[10px] text-white/40">{c.note}</p>}
                </td>
                <td className="text-ivory/85">{c.type === "PERCENT" ? `${c.value}%` : formatNaira(c.value)} off</td>
                <td className="text-white/55">{c.minSpend > 0 ? formatNaira(c.minSpend) : "—"}</td>
                <td className="text-white/55">{c.usedCount}{c.usageLimit > 0 ? ` / ${c.usageLimit}` : ""}</td>
                <td className="text-white/55">{c.expiresAt ? formatDate(c.expiresAt) : "No expiry"}</td>
                <td>
                  <span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", c.active ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-white/15 text-white/45")}>
                    {c.active ? "Active" : "Off"}
                  </span>
                </td>
                <td className="text-right">
                  <div className="flex items-center justify-end gap-1.5">
                    <button onClick={() => toggle(c)} className="rounded-lg border border-white/10 p-1.5 text-gold-300 transition hover:border-gold-500/40" title={c.active ? "Deactivate" : "Activate"}>
                      <Power size={13} />
                    </button>
                    <button onClick={() => remove(c)} className="rounded-lg border border-royal-500/40 p-1.5 text-royal-400 transition hover:bg-royal-500/10" title="Delete">
                      <Trash2 size={13} />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
