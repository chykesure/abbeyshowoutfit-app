"use client";

import { useState } from "react";
import { formatNaira } from "@/lib/utils";
import { Loader2, CheckCircle2 } from "lucide-react";

export default function AcademyRegister({ eventId, fee }: { eventId: string; fee: number }) {
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setError(null);
    if (!form.name || !form.email || !form.phone) {
      setError("All fields are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/academy/register", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...form, eventId }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Registration failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="mt-4 rounded-lg border border-gold-500/40 bg-gold-500/10 p-4 text-center">
        <CheckCircle2 size={20} className="mx-auto text-gold-400" />
        <p className="mt-2 text-sm font-semibold text-gold-300">Seat reserved</p>
        <p className="mt-1 text-xs text-white/60">
          {fee > 0 ? `Complete your registration fee of ${formatNaira(fee)} via transfer, details will be sent to ${form.email}.` : "Details sent to " + form.email}
        </p>
      </div>
    );
  }

  if (!open) {
    return <button onClick={() => setOpen(true)} className="btn-gold btn-sm">Register</button>;
  }

  return (
    <div className="mt-4 w-full space-y-3 rounded-lg border border-white/10 bg-ink-800 p-4">
      <input className="input" placeholder="Full name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
      <div className="grid grid-cols-2 gap-3">
        <input className="input" placeholder="Email" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
        <input className="input" placeholder="Phone" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} />
      </div>
      {error && <p className="text-xs text-royal-400">{error}</p>}
      <div className="flex gap-2">
        <button onClick={submit} disabled={submitting} className="btn-gold btn-sm flex-1">
          {submitting ? <Loader2 size={13} className="animate-spin" /> : "Confirm Registration"}
        </button>
        <button onClick={() => setOpen(false)} className="btn-dark btn-sm">Cancel</button>
      </div>
    </div>
  );
}
