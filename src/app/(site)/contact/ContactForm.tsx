"use client";

import { useState } from "react";
import { Loader2, CheckCircle2, Send } from "lucide-react";

export default function ContactForm() {
  const [form, setForm] = useState({ name: "", email: "", phone: "", subject: "", message: "" });
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async () => {
    setError(null);
    if (!form.name || !form.email || !form.message) {
      setError("Name, email and message are required.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/contact", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to send");
      setDone(true);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Failed to send");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="card p-8 text-center">
        <CheckCircle2 size={40} className="mx-auto text-gold-400" />
        <h3 className="mt-4 font-serif text-xl font-bold text-ivory">Message Received</h3>
        <p className="mt-2 text-sm text-white/55">Our client services team responds within one working day. For urgent orders, WhatsApp us directly.</p>
      </div>
    );
  }

  return (
    <div className="card p-6 sm:p-8">
      <div className="grid gap-4 sm:grid-cols-2">
        <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} /></div>
        <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} /></div>
      </div>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} /></div>
        <div><label className="label">Subject</label><input className="input" placeholder="e.g. Aso-ebi enquiry for 40 guests" value={form.subject} onChange={(e) => set("subject", e.target.value)} /></div>
      </div>
      <div className="mt-4"><label className="label">Message *</label><textarea rows={5} className="input" value={form.message} onChange={(e) => set("message", e.target.value)} placeholder="Tell us about your project, event or question…" /></div>
      {error && <p className="mt-3 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
      <button onClick={submit} disabled={submitting} className="btn-gold mt-5 w-full py-3.5 sm:w-auto sm:px-8">
        {submitting ? <Loader2 size={16} className="animate-spin" /> : <><Send size={15} /> Send Message</>}
      </button>
    </div>
  );
}
