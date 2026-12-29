"use client";

import { useState } from "react";
import { Loader2, Plus, Trash2, Ruler } from "lucide-react";

type Meas = {
  id: string; label: string; template: string; takenBy?: string | null; notes?: string | null;
  neck?: number | null; shoulder?: number | null; chest?: number | null; bust?: number | null;
  sleeveLength?: number | null; shirtLength?: number | null; waist?: number | null; hips?: number | null;
  thigh?: number | null; inseam?: number | null; trouserLength?: number | null; gownLength?: number | null;
  createdAt?: string;
};

const FIELDS: Array<{ key: keyof Meas; label: string }> = [
  { key: "neck", label: "Neck" }, { key: "shoulder", label: "Shoulder" }, { key: "chest", label: "Chest / Bust" },
  { key: "sleeveLength", label: "Sleeve Length" }, { key: "shirtLength", label: "Shirt Length" },
  { key: "waist", label: "Waist" }, { key: "hips", label: "Hips" }, { key: "thigh", label: "Thigh" },
  { key: "inseam", label: "Inseam" }, { key: "trouserLength", label: "Trouser Length" }, { key: "gownLength", label: "Gown Length" },
];

const TEMPLATES = ["FULL_NATIVE", "SHIRT_ONLY", "TROUSER_ONLY", "GOWN", "SUIT", "SKIRT_BLOUSE", "AGBADA"];

/** tailors read inches in halves — one clean decimal, no floating-point noise */
const fmt = (v: number) => {
  const s = v.toFixed(1);
  return s.endsWith(".0") ? s.slice(0, -2) : s;
};

export default function MeasurementsClient({ initial }: { initial: Meas[] }) {
  const [items, setItems] = useState<Meas[]>(initial);
  const [adding, setAdding] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ label: "", template: "FULL_NATIVE" });

  const save = async () => {
    if (!form.label) return;
    setSaving(true);
    const payload: Record<string, unknown> = { label: form.label, template: form.template };
    for (const f of FIELDS) {
      if (form[f.key]) payload[f.key] = parseFloat(form[f.key]);
    }
    const res = await fetch("/api/measurements", {
      method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
    });
    if (res.ok) {
      const data = await res.json();
      setItems((prev) => [data.measurement, ...prev]);
      setForm({ label: "", template: "FULL_NATIVE" });
      setAdding(false);
    }
    setSaving(false);
  };

  const remove = async (id: string) => {
    await fetch(`/api/measurements?id=${id}`, { method: "DELETE" });
    setItems((prev) => prev.filter((m) => m.id !== id));
  };

  return (
    <div>
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="font-serif text-2xl font-black text-ivory sm:text-3xl">My <span className="gold-text">Measurements</span></h1>
          <p className="mt-1 text-sm text-white/50">Your body block archive, reuse for any bespoke order. Only you and your fitting officer can see this.</p>
        </div>
        <button onClick={() => setAdding(!adding)} className="btn-gold btn-sm shrink-0"><Plus size={14} /> {adding ? "Close Form" : "Add Profile"}</button>
      </div>

      {adding && (
        <div className="card mt-6 p-6">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Profile Name *</label>
              <input className="input" placeholder="e.g. Agbada Set, December" value={form.label ?? ""} onChange={(e) => setForm({ ...form, label: e.target.value })} />
            </div>
            <div>
              <label className="label">Template</label>
              <select className="input" value={form.template ?? ""} onChange={(e) => setForm({ ...form, template: e.target.value })}>
                {TEMPLATES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
              </select>
            </div>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {FIELDS.map((f) => (
              <div key={String(f.key)}>
                <label className="label">{f.label} (in)</label>
                <input type="number" step="0.5" className="input" placeholder="Not set" value={form[String(f.key)] ?? ""} onChange={(e) => setForm({ ...form, [f.key]: e.target.value })} />
              </div>
            ))}
          </div>
          <div className="mt-5 flex gap-3">
            <button onClick={save} disabled={saving} className="btn-gold btn-sm">{saving ? <Loader2 size={13} className="animate-spin" /> : "Save Profile"}</button>
            <button onClick={() => setAdding(false)} className="btn-dark btn-sm">Cancel</button>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 sm:grid-cols-2 sm:gap-5">
        {items.length === 0 && (
          <div className="col-span-full rounded-xl border border-dashed border-white/10 p-10 text-center text-sm text-white/45">
            No measurement profiles yet. Add one, or book a free professional fitting at any branch.
          </div>
        )}
        {items.map((m) => (
          <div key={m.id} className="card relative p-5">
            <button onClick={() => remove(m.id)} className="absolute right-3 top-3 rounded-md p-1.5 text-white/30 hover:text-royal-400" aria-label={`Delete ${m.label}`}><Trash2 size={15} /></button>
            <p className="flex items-center gap-2 pr-9 font-serif text-lg font-bold text-ivory"><Ruler size={16} className="shrink-0 text-gold-400" /> {m.label}</p>
            <p className="mt-1 text-[11px] uppercase tracking-wider text-gold-500">{m.template.replace(/_/g, " ")} {m.takenBy ? `· by ${m.takenBy}` : ""}</p>
            <div className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2.5 text-sm sm:grid-cols-3">
              {FIELDS.map((f) => m[f.key] != null && (
                <div key={String(f.key)} className="flex items-center justify-between gap-2 border-b border-white/5 pb-1.5">
                  <span className="text-white/45">{f.label.split(" ")[0]}</span>
                  <span className="font-semibold text-ivory/85">{fmt(m[f.key] as number)}&quot;</span>
                </div>
              ))}
            </div>
            {m.notes && <p className="mt-3 text-xs italic text-white/45">&ldquo;{m.notes}&rdquo;</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
