"use client";

import { useState } from "react";
import Link from "next/link";
import { cx } from "@/lib/utils";
import { CalendarCheck, Video, Store, Ruler, MessageCircle, PackageCheck, Coffee, Check } from "lucide-react";

const TYPES = [
  { key: "FITTING", label: "Fitting", icon: Ruler, desc: "Try on and perfect the fit of your order" },
  { key: "MEASUREMENT", label: "Measurement", icon: Ruler, desc: "Get measured by our tailors (free)" },
  { key: "CONSULTATION", label: "Style consultation", icon: Coffee, desc: "Sit with the designer, choose fabrics & styles" },
  { key: "VIRTUAL", label: "Virtual consultation", icon: Video, desc: "Video call — perfect for clients outside Nigeria" },
  { key: "DELIVERY", label: "Delivery / pickup", icon: PackageCheck, desc: "Collect a ready order at the showroom" },
];

const BRANCH_OPTIONS = [
  { value: "", label: "Either branch" },
  { value: "SHOWROOM", label: "Show Room — Otapete, Ilesa" },
  { value: "PROD-OFFICE", label: "Production Office — Oko-Oye, Ilesa" },
];

const TIMES = ["09:00", "10:00", "11:00", "12:00", "13:00", "14:00", "15:00", "16:00", "17:00"];

export default function AppointmentsPage() {
  const [form, setForm] = useState({ type: "FITTING", date: "", time: "10:00", branchId: "", name: "", phone: "", email: "", notes: "" });
  const [busy, setBusy] = useState(false);
  const [done, setDone] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isVirtual = form.type === "VIRTUAL";

  const submit = async () => {
    setError(null);
    if (!form.date || !form.name || !form.phone) {
      setError("Please choose a date and fill your name and phone number.");
      return;
    }
    setBusy(true);
    try {
      const res = await fetch("/api/appointments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, branchId: isVirtual ? null : form.branchId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Booking failed");
      setDone(data.message);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Booking failed");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="bg-ink-900">
        <div className="container-lux flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
          <Check size={44} className="text-emerald-400" />
          <h1 className="mt-5 font-serif text-3xl font-black text-ivory">Booking received</h1>
          <p className="mt-3 max-w-md text-sm leading-relaxed text-white/60">{done}</p>
          <div className="mt-7 flex flex-wrap justify-center gap-3">
            <Link href="/" className="btn-gold px-6 py-3">Back to home</Link>
            <Link href="/shop" className="btn-ghost px-6 py-3">Browse the collection</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-14">
        <div className="mx-auto max-w-3xl text-center">
          <p className="kicker">Visit The House</p>
          <h1 className="mt-3 font-serif text-4xl font-black text-ivory sm:text-5xl">
            Book An <span className="gold-text">Appointment</span>
          </h1>
          <p className="mt-5 leading-relaxed text-white/60">
            Fittings, measurements, style consultations — or a video call if you are ordering from outside Nigeria.
            We confirm every booking on WhatsApp within working hours.
          </p>
        </div>

        <div className="mx-auto mt-10 max-w-3xl">
          <div className="card p-6 sm:p-8">
            {error && <p className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
            <label className="label">What do you need?</label>
            <div className="mt-2 grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
              {TYPES.map((t) => (
                <button
                  key={t.key}
                  onClick={() => setForm({ ...form, type: t.key })}
                  className={cx("flex items-start gap-3 rounded-xl border p-3.5 text-left transition", form.type === t.key ? "border-gold-500 bg-gold-500/10" : "border-white/10 bg-ink-850 hover:border-gold-500/40")}
                >
                  <t.icon size={18} className={form.type === t.key ? "mt-0.5 text-gold-400" : "mt-0.5 text-white/40"} />
                  <span>
                    <span className={cx("block text-sm font-semibold", form.type === t.key ? "text-gold-300" : "text-ivory/80")}>{t.label}</span>
                    <span className="mt-0.5 block text-[11px] leading-snug text-white/45">{t.desc}</span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <div>
                <label className="label">Date *</label>
                <input type="date" className="input" value={form.date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setForm({ ...form, date: e.target.value })} />
              </div>
              <div>
                <label className="label">Preferred time</label>
                <select className="input" value={form.time} onChange={(e) => setForm({ ...form, time: e.target.value })}>
                  {TIMES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label">{isVirtual ? "Call channel" : "Branch"}</label>
                {isVirtual ? (
                  <div className="flex h-[42px] items-center rounded-lg border border-white/10 bg-ink-800 px-3.5 text-sm text-white/60">
                    <Video size={15} className="mr-2 text-gold-400" /> WhatsApp / video call
                  </div>
                ) : (
                  <select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}>
                    {BRANCH_OPTIONS.map((b) => <option key={b.value} value={b.value}>{b.label}</option>)}
                  </select>
                )}
              </div>
            </div>

            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <div><label className="label">Full name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Folake Adeyemi" /></div>
              <div><label className="label">Phone (WhatsApp) *</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+234 ..." /></div>
              <div className="sm:col-span-2"><label className="label">Email</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" /></div>
              <div className="sm:col-span-2">
                <label className="label">Notes</label>
                <textarea className="input min-h-20" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })}
                  placeholder={isVirtual ? "Tell us your country/time zone and what you want to design." : "Your order number, the occasion you are dressing for, anything helpful."} />
              </div>
            </div>

            <button onClick={submit} disabled={busy} className="btn-gold mt-6 w-full py-3.5">
              {busy ? "Booking..." : <><CalendarCheck size={16} /> Confirm Booking</>}
            </button>
            <p className="mt-3 flex items-center justify-center gap-1.5 text-[11px] text-white/40">
              <Store size={12} /> Walk-ins are still welcome at Otapete — booking simply means zero waiting.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
