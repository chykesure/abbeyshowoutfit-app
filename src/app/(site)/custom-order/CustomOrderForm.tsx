"use client";

import { useState } from "react";
import { formatNaira, cx } from "@/lib/utils";
import { Loader2, CheckCircle2, Ruler, Scissors, Crown, Sparkles } from "lucide-react";

const CLOTHING_TYPES = ["Agbada (3-piece)", "Boubou / Grand Robe", "Senator Suit", "Kaftan", "Bridal Gown", "Evening Gown", "Aso-Ebi Set (per outfit)", "Suit / Tuxedo", "Kids Native Set", "Other"];
const OCCASIONS = ["Wedding", "Traditional Wedding", "Engagement / Nikkah", "Birthday", "Owambe Party", "Corporate Event", "Religious Ceremony", "Photoshoot", "Everyday Wardrobe", "Other"];
const FABRIC_PREFS = ["Guara Brocade", "Swiss Voile Lace", "French Lace", "Aso-Oke", "Ankara / Wax Print", "Italian Silk", "Suiting Wool", "George", "Chiffon", "Advise me (consultation)"];

// ---- design studio: base prices + optional add-ons, live estimate in naira ----
const BASE_PRICE: Record<string, number> = {
  "Agbada (3-piece)": 85000, "Boubou / Grand Robe": 60000, "Senator Suit": 45000,
  "Kaftan": 30000, "Bridal Gown": 250000, "Evening Gown": 150000,
  "Aso-Ebi Set (per outfit)": 40000, "Suit / Tuxedo": 120000, "Kids Native Set": 20000, "Other": 50000,
};
const COLLARS = ["Round neck", "Mandarin", "Kent", "Notch lapel"];
const CUFFS = ["Single", "Double", "French"];
const POCKETS = ["None", "Single chest", "Double chest", "Detachable flap"];
const EMBROIDERY = [
  { key: "None", price: 0 }, { key: "Name / monogram", price: 5000 },
  { key: "Chest plate", price: 25000 }, { key: "Full hand-guided", price: 60000 },
];
const ADDONS = [
  { key: "fila", label: "Matching fila cap", price: 8000 },
  { key: "lining", label: "Full inner lining", price: 6000 },
  { key: "express", label: "Express lane (10-day cycle)", price: 15000 },
];

const templateFields: Record<string, Array<{ key: string; label: string; female?: boolean }>> = {
  FULL: [
    { key: "neck", label: "Neck" }, { key: "shoulder", label: "Shoulder" },
    { key: "chest", label: "Chest (men) / Bust (women)", female: false },
    { key: "sleeveLength", label: "Sleeve Length" }, { key: "shirtLength", label: "Top / Shirt Length" },
    { key: "waist", label: "Waist" }, { key: "hips", label: "Hips" },
    { key: "thigh", label: "Thigh" }, { key: "trouserLength", label: "Trouser Length" },
    { key: "inseam", label: "Inseam" },
  ],
};

export default function CustomOrderForm() {
  const [step, setStep] = useState(1);
  const [submitting, setSubmitting] = useState(false);
  const [done, setDone] = useState<{ orderNo: string; estimate: number } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [gender, setGender] = useState<"MALE" | "FEMALE">("MALE");
  const [studio, setStudio] = useState({ collar: "Mandarin", cuff: "Single", pockets: "Double chest", embroidery: "Chest plate", fila: false, lining: false, express: false });
  const [form, setForm] = useState({
    name: "", email: "", phone: "", occasion: "", clothingType: "", fabricChoice: "",
    designNotes: "", deliveryDate: "", branch: "", referenceImage: "" as string | undefined,
    m: {} as Record<string, string>,
  });

  // live estimate from the design studio
  const estimate = (BASE_PRICE[form.clothingType] ?? 0)
    + (EMBROIDERY.find((e) => e.key === studio.embroidery)?.price ?? 0)
    + (studio.cuff === "French" ? 3000 : 0)
    + (studio.pockets === "Detachable flap" ? 3000 : 0)
    + ADDONS.filter((a) => studio[a.key as "fila" | "lining" | "express"]).reduce((s, a) => s + a.price, 0);

  const studioNotes = form.clothingType
    ? `Design studio: ${studio.collar} collar, ${studio.cuff.toLowerCase()} cuff, ${studio.pockets.toLowerCase()} pockets, ${studio.embroidery.toLowerCase()} embroidery${studio.fila ? ", matching fila cap" : ""}${studio.lining ? ", full lining" : ""}${studio.express ? ", EXPRESS lane" : ""}. Studio estimate ${formatNaira(estimate)}.`
    : "";

  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));
  const setM = (k: string, v: string) => setForm((f) => ({ ...f, m: { ...f.m, [k]: v } }));

  const submit = async () => {
    setError(null);
    if (!form.name || !form.email || !form.phone || !form.clothingType) {
      setError("Please complete your contact details and clothing type.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/custom", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...form,
          designNotes: [form.designNotes, studioNotes].filter(Boolean).join("\n\n"),
          quotationPrice: estimate || undefined,
          measurement: { ...form.m, template: gender === "MALE" ? "FULL_NATIVE" : "GOWN" },
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Submission failed");
      setDone({ orderNo: data.orderNo, estimate: data.estimate });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Submission failed");
    } finally {
      setSubmitting(false);
    }
  };

  if (done) {
    return (
      <div className="card mx-auto max-w-xl p-8 text-center">
        <CheckCircle2 size={44} className="mx-auto text-gold-400" />
        <h2 className="mt-4 font-serif text-2xl font-black text-ivory">Bespoke Request Received</h2>
        <p className="mt-2 text-sm text-white/60">Our sales officers will review your request, confirm the quotation and send payment instructions within 24 hours.</p>
        <div className="mx-auto mt-6 max-w-xs rounded-xl border border-gold-500/30 bg-ink-800 p-4">
          <p className="text-[11px] uppercase tracking-wider text-stone2">Tracking number</p>
          <p className="mt-1 font-mono text-xl font-bold text-gold-400">{done.orderNo}</p>
          <p className="mt-2 text-xs text-white/50">Starting estimate: {formatNaira(done.estimate)}</p>
        </div>
        <a href={`/track?order=${done.orderNo}`} className="btn-gold mt-7 inline-flex px-6 py-3">Track This Order</a>
      </div>
    );
  }

  return (
    <div className="card overflow-hidden">
      {/* steps header */}
      <div className="flex border-b border-white/10">
        {[1, 2, 3].map((s) => (
          <button key={s} onClick={() => setStep(s)} className={cx("flex flex-1 items-center justify-center gap-2 px-4 py-4 text-xs font-semibold uppercase tracking-wider transition", step === s ? "border-b-2 border-gold-500 bg-gold-500/5 text-gold-300" : "text-white/40 hover:text-white/60")}>
            <span className={cx("flex h-6 w-6 items-center justify-center rounded-full border text-[11px]", step >= s ? "border-gold-500 bg-gold-500/20 text-gold-300" : "border-white/20")}>{s}</span>
            {s === 1 ? "The Piece" : s === 2 ? "Measurements" : "Contact"}
          </button>
        ))}
      </div>

      <div className="p-6 sm:p-8">
        {step === 1 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">What are we making? *</label>
                <select className="input" value={form.clothingType} onChange={(e) => set("clothingType", e.target.value)}>
                  <option value="">Select garment…</option>
                  {CLOTHING_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Occasion</label>
                <select className="input" value={form.occasion} onChange={(e) => set("occasion", e.target.value)}>
                  <option value="">Select occasion…</option>
                  {OCCASIONS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="label">Fabric Preference</label>
                <select className="input" value={form.fabricChoice} onChange={(e) => set("fabricChoice", e.target.value)}>
                  <option value="">Select fabric…</option>
                  {FABRIC_PREFS.map((t) => <option key={t} value={t}>{t}</option>)}
                </select>
              </div>
              <div>
                <label className="label">Needed By</label>
                <input type="date" className="input" value={form.deliveryDate} onChange={(e) => set("deliveryDate", e.target.value)} min={new Date(Date.now() + 14 * 86400000).toISOString().slice(0, 10)} />
              </div>
            </div>
            <div>
              <label className="label">Design Notes, describe your vision</label>
              <textarea rows={4} className="input" placeholder="e.g. Gold hand-embroidery on the chest plate and cuffs, mandarin collar, two inside pockets, matching fila cap. Reference photo will be sent on WhatsApp…" value={form.designNotes} onChange={(e) => set("designNotes", e.target.value)} />
            </div>
            <div>
              <label className="label">Reference Photo Link (optional)</label>
              <input className="input" placeholder="Paste a link to your reference image (or send via WhatsApp after submitting)" value={form.referenceImage ?? ""} onChange={(e) => setForm({ ...form, referenceImage: e.target.value })} />
            </div>

            {/* ============ design studio ============ */}
            <div className="rounded-xl border border-gold-500/25 bg-gold-500/5 p-4">
              <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-gold-400"><Crown size={13} /> Design studio — build your signature details</p>
              <div className="mt-3.5 grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Collar</label>
                  <div className="flex flex-wrap gap-1.5">
                    {COLLARS.map((o) => <button key={o} onClick={() => setStudio({ ...studio, collar: o })} className={cx("rounded-lg border px-2.5 py-1.5 text-xs transition", studio.collar === o ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>{o}</button>)}
                  </div>
                </div>
                <div>
                  <label className="label">Cuffs</label>
                  <div className="flex flex-wrap gap-1.5">
                    {CUFFS.map((o) => <button key={o} onClick={() => setStudio({ ...studio, cuff: o })} className={cx("rounded-lg border px-2.5 py-1.5 text-xs transition", studio.cuff === o ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>{o}</button>)}
                  </div>
                </div>
                <div>
                  <label className="label">Pockets</label>
                  <div className="flex flex-wrap gap-1.5">
                    {POCKETS.map((o) => <button key={o} onClick={() => setStudio({ ...studio, pockets: o })} className={cx("rounded-lg border px-2.5 py-1.5 text-xs transition", studio.pockets === o ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>{o}</button>)}
                  </div>
                </div>
                <div>
                  <label className="label">Embroidery</label>
                  <div className="flex flex-wrap gap-1.5">
                    {EMBROIDERY.map((o) => <button key={o.key} onClick={() => setStudio({ ...studio, embroidery: o.key })} className={cx("rounded-lg border px-2.5 py-1.5 text-xs transition", studio.embroidery === o.key ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>{o.key}{o.price > 0 ? <span className="ml-1 text-[9px] text-gold-500">+{o.price / 1000}k</span> : null}</button>)}
                  </div>
                </div>
              </div>
              <div className="mt-3.5 flex flex-wrap gap-2">
                {ADDONS.map((a) => {
                  const on = studio[a.key as "fila" | "lining" | "express"];
                  return (
                    <button key={a.key} onClick={() => setStudio({ ...studio, [a.key]: !on })} className={cx("rounded-lg border px-3 py-1.5 text-xs transition", on ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>
                      {a.label} <span className="text-[9px] text-gold-500">+{formatNaira(a.price)}</span>
                    </button>
                  );
                })}
              </div>
              <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-gold-500/20 pt-3.5">
                <p className="text-xs text-white/50">{form.clothingType ? "Live studio estimate — the house confirms the final quote." : "Choose a garment above to see the estimate."}</p>
                <p className="font-serif text-xl font-bold text-gold-400">{form.clothingType ? formatNaira(estimate) : "—"}</p>
              </div>
            </div>

            <div className="flex justify-end"><button onClick={() => setStep(2)} className="btn-gold px-6">Continue To Measurements</button></div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <p className="label mb-0">Whose measurements?</p>
              <div className="flex gap-2">
                {(["MALE", "FEMALE"] as const).map((g) => (
                  <button key={g} onClick={() => setGender(g)} className={cx("badge border", gender === g ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/15 text-white/50")}>{g === "MALE" ? "Male Cut" : "Female Cut"}</button>
                ))}
              </div>
            </div>
            <div className="rounded-xl border border-gold-500/20 bg-gold-500/5 p-4 text-xs leading-relaxed text-white/60">
              <p className="flex items-center gap-1.5 font-semibold text-gold-300"><Ruler size={13} /> Measurement tips</p>
              <p className="mt-1.5">Measure over a light shirt, tape snug but not tight. If unsure, leave a field blank and book a fitting, our officers measure professionally at any branch, free.</p>
            </div>
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
              {templateFields.FULL.map((f) => (
                <div key={f.key}>
                  <label className="label">{f.label} (in)</label>
                  <input type="number" step="0.5" className="input" placeholder="Not set" value={form.m[f.key] ?? ""} onChange={(e) => setM(f.key, e.target.value)} />
                </div>
              ))}
            </div>
            <div className="flex justify-between">
              <button onClick={() => setStep(1)} className="btn-dark px-6">Back</button>
              <button onClick={() => setStep(3)} className="btn-gold px-6">Continue To Contact</button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Adebola Williams" /></div>
              <div><label className="label">Phone / WhatsApp *</label><input className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+234 800 000 0000" /></div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@email.com" /></div>
              <div>
                <label className="label">Preferred Branch</label>
                <select className="input" value={form.branch} onChange={(e) => set("branch", e.target.value)}>
                  <option value="">Any branch</option>
                  <option value="SHOWROOM">Show Room, Otapete, Ilesa (HQ)</option>
                  <option value="PROD-OFFICE">Production Office, Oko-Oye, Ilesa</option>
                </select>
              </div>
            </div>
            {error && <p className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
            <div className="flex justify-between pt-2">
              <button onClick={() => setStep(2)} className="btn-dark px-6">Back</button>
              <button onClick={submit} disabled={submitting} className="btn-gold px-7">
                {submitting ? <Loader2 size={16} className="animate-spin" /> : <><Scissors size={15} /> Submit Bespoke Request</>}
              </button>
            </div>
            <p className="text-center text-[11px] text-white/40">No payment now, we confirm fabric, costing and quotation first.</p>
          </div>
        )}
      </div>
    </div>
  );
}
