"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { cx, formatNaira } from "@/lib/utils";
import { Loader2, Check, Search, UserPlus, Ruler, Wallet, Scissors, PartyPopper, ChevronLeft, ChevronRight } from "lucide-react";

type CustomerLite = { id: string; name: string; phone: string; whatsapp: string | null; email: string | null; gender: string | null; city: string | null; address: string | null };
type MeasurementLite = { id: string; customerId: string; label: string; template: string; createdAt: string };
type BranchLite = { code: string; name: string; city: string };

const MEASUREMENT_FIELDS: Record<string, Array<[string, string]>> = {
  FULL_NATIVE: [["neck", "Neck"], ["shoulder", "Shoulder"], ["chest", "Chest"], ["sleeveLength", "Sleeve Length"], ["shirtLength", "Top Length"], ["waist", "Waist"], ["hips", "Hips"], ["thigh", "Thigh"], ["inseam", "Inseam"], ["trouserLength", "Trouser Length"]],
  AGBADA: [["neck", "Neck"], ["shoulder", "Shoulder"], ["chest", "Chest"], ["sleeveLength", "Sleeve Length"], ["shirtLength", "Inner Top Length"], ["waist", "Waist"], ["gownLength", "Agbada Length"]],
  SHIRT_ONLY: [["neck", "Neck"], ["shoulder", "Shoulder"], ["chest", "Chest"], ["sleeveLength", "Sleeve Length"], ["shirtLength", "Shirt Length"]],
  TROUSER_ONLY: [["waist", "Waist"], ["hips", "Hips"], ["thigh", "Thigh"], ["knee", "Knee"], ["inseam", "Inseam"], ["trouserLength", "Trouser Length"]],
  GOWN: [["shoulder", "Shoulder"], ["bust", "Bust"], ["underBust", "Under Bust"], ["waist", "Waist"], ["hips", "Hips"], ["gownLength", "Gown Length"]],
  SUIT: [["neck", "Neck"], ["shoulder", "Shoulder"], ["chest", "Chest"], ["sleeveLength", "Sleeve Length"], ["armLength", "Arm Length"], ["bicep", "Bicep"], ["shirtLength", "Jacket Length"], ["waist", "Waist"], ["trouserLength", "Trouser Length"]],
  SKIRT_BLOUSE: [["shoulder", "Shoulder"], ["bust", "Bust"], ["underBust", "Under Bust"], ["waist", "Waist"], ["hips", "Hips"], ["skirtLength", "Skirt Length"], ["sleeveLength", "Sleeve Length"]],
};

const CLOTHING_TYPES = ["Agbada (3-piece)", "Senator Set", "Kaftan", "Boubou", "Gown", "Skirt & Blouse", "Suit / Tuxedo", "Ankara Set", "Kids Outfit", "Uniform Set"];

const STEPS = ["Customer", "The Outfit", "Measurements", "Price & Deposit"];

export default function WalkInWizard({
  customers, branches, measurements, staffName,
}: {
  customers: CustomerLite[];
  branches: BranchLite[];
  measurements: MeasurementLite[];
  staffName: string;
}) {
  const router = useRouter();
  const [step, setStep] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState<{ orderNo: string; orderId: string; deposit: number; total: number } | null>(null);

  // step 1
  const [mode, setMode] = useState<"existing" | "new">("new");
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<CustomerLite | null>(null);
  const [cust, setCust] = useState({ name: "", phone: "", whatsapp: "", email: "", gender: "", city: "", address: "" });

  // step 2
  const [outfit, setOutfit] = useState({ clothingType: CLOTHING_TYPES[0], occasion: "", fabricChoice: "", designNotes: "", deliveryDate: "", priority: "NORMAL", branchCode: branches[0]?.code ?? "" });

  // step 3
  const [mMode, setMMode] = useState<"new" | "existing" | "skip">("new");
  const [template, setTemplate] = useState("FULL_NATIVE");
  const [mLabel, setMLabel] = useState("");
  const [mVals, setMVals] = useState<Record<string, string>>({});
  const [existingM, setExistingM] = useState("");

  // step 4
  const [price, setPrice] = useState("");
  const [discount, setDiscount] = useState("0");
  const [deposit, setDeposit] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("CASH");
  const [items, setItems] = useState<Array<{ name: string; qty: string; unitPrice: string }>>([]);

  const custMeasurements = useMemo(() => (picked ? measurements.filter((m) => m.customerId === picked.id) : []), [picked, measurements]);
  const filteredCustomers = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return customers.slice(0, 8);
    return customers.filter((c) => c.name.toLowerCase().includes(q) || c.phone.replace(/\D/g, "").includes(q.replace(/\D/g, ""))).slice(0, 8);
  }, [customers, query]);

  const total = Math.max(0, (parseFloat(price) || 0) - (parseFloat(discount) || 0));
  const depositNum = parseFloat(deposit) || 0;

  const submit = async () => {
    setBusy(true); setError(null);
    try {
      const payload = {
        customer: mode === "existing" ? { id: picked?.id, phone: cust.phone || undefined, whatsapp: cust.whatsapp || undefined, address: cust.address || undefined, city: cust.city || undefined } : cust,
        clothingType: outfit.clothingType,
        occasion: outfit.occasion || undefined,
        fabricChoice: outfit.fabricChoice || undefined,
        designNotes: outfit.designNotes || undefined,
        deliveryDate: outfit.deliveryDate || undefined,
        priority: outfit.priority,
        branchCode: outfit.branchCode || undefined,
        quotationPrice: price,
        discount,
        deposit: depositNum > 0 ? deposit : undefined,
        paymentMethod,
        items: items.length ? items : undefined,
        measurementId: mMode === "existing" ? existingM : undefined,
        measurement: mMode === "new" ? { label: mLabel, template, ...mVals } : undefined,
      };
      const res = await fetch("/api/orders", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not create the order");
      setDone({ orderNo: data.orderNo, orderId: data.orderId, deposit: depositNum, total });
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create the order");
    } finally {
      setBusy(false);
    }
  };

  if (done) {
    return (
      <div className="card mx-auto mt-8 max-w-xl p-8 text-center">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/10">
          <PartyPopper size={24} className="text-gold-400" />
        </div>
        <h2 className="mt-4 font-serif text-2xl font-black text-ivory">Order {done.orderNo} Created</h2>
        <p className="mt-2 text-sm text-white/55">
          {formatNaira(done.total)} agreed{done.deposit > 0 ? ` · ${formatNaira(done.deposit)} deposit confirmed` : " · no deposit recorded yet"}.
          The outfit is already on the production board at the cutting stage.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link href={`/admin/orders/${done.orderId}`} className="btn-gold btn-sm">Open Order File</Link>
          <Link href="/admin/production" className="btn-dark btn-sm border border-white/10">Production Board</Link>
          <button onClick={() => { setDone(null); setStep(0); setPicked(null); setCust({ name: "", phone: "", whatsapp: "", email: "", gender: "", city: "", address: "" }); setMVals({}); setMMode("new"); setPrice(""); setDeposit(""); setDiscount("0"); setItems([]); }} className="btn-dark btn-sm border border-white/10">Next Customer</button>
        </div>
      </div>
    );
  }

  const stepValid = [
    mode === "existing" ? !!picked : cust.name.trim() !== "" && cust.phone.trim() !== "",
    outfit.clothingType.trim() !== "",
    true,
    (parseFloat(price) || 0) > 0 && depositNum <= total,
  ];

  return (
    <div className="mx-auto mt-8 max-w-3xl">
      {/* stepper */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex flex-1 items-center gap-2">
            <button onClick={() => i < step && setStep(i)} className={cx("flex h-8 w-8 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition",
              i < step ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-400" : i === step ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/15 text-white/35")}>
              {i < step ? <Check size={13} /> : i + 1}
            </button>
            <span className={cx("hidden text-xs font-semibold sm:block", i === step ? "text-gold-300" : "text-white/40")}>{s}</span>
            {i < STEPS.length - 1 && <div className={cx("h-px flex-1", i < step ? "bg-emerald-500/40" : "bg-white/10")} />}
          </div>
        ))}
      </div>

      <div className="card mt-6 p-6 sm:p-8">
        {/* STEP 1: customer */}
        {step === 0 && (
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory"><UserPlus size={18} className="text-gold-400" /> Who Is The Customer?</h2>
            <div className="mt-4 flex gap-2">
              <button onClick={() => setMode("new")} className={cx("badge border px-4 py-2", mode === "new" ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-white/50")}>New customer</button>
              <button onClick={() => setMode("existing")} className={cx("badge border px-4 py-2", mode === "existing" ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-white/50")}>Returning customer</button>
            </div>
            {mode === "new" ? (
              <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
                <div><label className="label">Full Name *</label><input className="input" value={cust.name} onChange={(e) => setCust({ ...cust, name: e.target.value })} placeholder="e.g. Adebayo Johnson" /></div>
                <div><label className="label">Phone *</label><input className="input" value={cust.phone} onChange={(e) => setCust({ ...cust, phone: e.target.value })} placeholder="+234 800 000 0000" /></div>
                <div><label className="label">WhatsApp</label><input className="input" value={cust.whatsapp} onChange={(e) => setCust({ ...cust, whatsapp: e.target.value })} placeholder="same as phone if empty" /></div>
                <div><label className="label">Email</label><input className="input" type="email" value={cust.email} onChange={(e) => setCust({ ...cust, email: e.target.value })} placeholder="optional" /></div>
                <div><label className="label">Gender</label><select className="input" value={cust.gender} onChange={(e) => setCust({ ...cust, gender: e.target.value })}><option value="">Prefer not to say</option><option value="MALE">Male</option><option value="FEMALE">Female</option></select></div>
                <div><label className="label">City</label><input className="input" value={cust.city} onChange={(e) => setCust({ ...cust, city: e.target.value })} placeholder="Ilesa" /></div>
                <div className="sm:col-span-2"><label className="label">Address</label><input className="input" value={cust.address} onChange={(e) => setCust({ ...cust, address: e.target.value })} placeholder="street, area" /></div>
              </div>
            ) : (
              <div className="mt-5">
                <div className="relative">
                  <Search size={15} className="absolute left-3 top-3 text-white/30" />
                  <input className="input pl-9" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search by name or phone" />
                </div>
                <div className="mt-3 space-y-2">
                  {filteredCustomers.map((c) => (
                    <button key={c.id} onClick={() => { setPicked(c); setQuery(c.name); }}
                      className={cx("flex w-full items-center justify-between rounded-lg border px-4 py-2.5 text-left transition", picked?.id === c.id ? "border-gold-500/60 bg-gold-500/10" : "border-white/10 bg-ink-800 hover:border-gold-500/40")}>
                      <span>
                        <span className="text-sm font-semibold text-ivory">{c.name}</span>
                        <span className="ml-2 text-xs text-white/40">{c.phone}{c.city ? ` · ${c.city}` : ""}</span>
                      </span>
                      {picked?.id === c.id && <Check size={14} className="text-gold-400" />}
                    </button>
                  ))}
                  {picked && custMeasurements.length > 0 && (
                    <p className="rounded-lg border border-gold-500/30 bg-gold-500/5 px-4 py-2 text-xs text-gold-300"><Ruler size={12} className="mr-1 inline" /> {picked.name} has {custMeasurements.length} saved measurement profile(s) — you can reuse them in step 3.</p>
                  )}
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 2: outfit */}
        {step === 1 && (
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory"><Scissors size={18} className="text-gold-400" /> What Are We Sewing?</h2>
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div><label className="label">Clothing Type *</label><select className="input" value={outfit.clothingType} onChange={(e) => setOutfit({ ...outfit, clothingType: e.target.value })}>{CLOTHING_TYPES.map((t) => <option key={t}>{t}</option>)}</select></div>
              <div><label className="label">Occasion</label><input className="input" value={outfit.occasion} onChange={(e) => setOutfit({ ...outfit, occasion: e.target.value })} placeholder="wedding, burial, Sallah…" /></div>
              <div><label className="label">Fabric Choice</label><input className="input" value={outfit.fabricChoice} onChange={(e) => setOutfit({ ...outfit, fabricChoice: e.target.value })} placeholder="e.g. Royal Guara Brocade, Gold" /></div>
              <div><label className="label">Delivery Date</label><input className="input" type="date" value={outfit.deliveryDate} onChange={(e) => setOutfit({ ...outfit, deliveryDate: e.target.value })} /></div>
              <div><label className="label">Priority</label><select className="input" value={outfit.priority} onChange={(e) => setOutfit({ ...outfit, priority: e.target.value })}><option value="NORMAL">Normal</option><option value="EXPRESS">Express (extra urgency)</option></select></div>
              <div><label className="label">Handle At Branch</label><select className="input" value={outfit.branchCode} onChange={(e) => setOutfit({ ...outfit, branchCode: e.target.value })}>{branches.map((b) => <option key={b.code} value={b.code}>{b.name}</option>)}</select></div>
              <div className="sm:col-span-2"><label className="label">Design Notes</label><textarea className="input min-h-20" value={outfit.designNotes} onChange={(e) => setOutfit({ ...outfit, designNotes: e.target.value })} placeholder="style details, embroidery, collar type…" /></div>
            </div>
          </div>
        )}

        {/* STEP 3: measurements */}
        {step === 2 && (
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory"><Ruler size={18} className="text-gold-400" /> Measurements (inches)</h2>
            <div className="mt-4 flex flex-wrap gap-2">
              <button onClick={() => setMMode("new")} className={cx("badge border px-4 py-2", mMode === "new" ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-white/50")}>Take new measurements</button>
              <button onClick={() => setMMode("existing")} disabled={custMeasurements.length === 0} className={cx("badge border px-4 py-2 disabled:opacity-30", mMode === "existing" ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-white/50")}>Use saved profile ({custMeasurements.length})</button>
              <button onClick={() => setMMode("skip")} className={cx("badge border px-4 py-2", mMode === "skip" ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 text-white/50")}>Skip for now</button>
            </div>
            {mMode === "new" && (
              <div className="mt-5">
                <div className="grid gap-3.5 sm:grid-cols-2">
                  <div><label className="label">Profile Label</label><input className="input" value={mLabel} onChange={(e) => setMLabel(e.target.value)} placeholder={`${outfit.clothingType}, ${cust.name || picked?.name || "customer"}`} /></div>
                  <div><label className="label">Body Template</label><select className="input" value={template} onChange={(e) => { setTemplate(e.target.value); setMVals({}); }}>{Object.keys(MEASUREMENT_FIELDS).map((t) => <option key={t} value={t}>{t.replace(/_/g, " ")}</option>)}</select></div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {MEASUREMENT_FIELDS[template].map(([key, label]) => (
                    <div key={key}><label className="label">{label}</label><input className="input py-2" inputMode="decimal" value={mVals[key] ?? ""} onChange={(e) => setMVals({ ...mVals, [key]: e.target.value })} placeholder="-" /></div>
                  ))}
                </div>
              </div>
            )}
            {mMode === "existing" && (
              <div className="mt-5 space-y-2">
                {custMeasurements.map((m) => (
                  <button key={m.id} onClick={() => setExistingM(m.id)}
                    className={cx("flex w-full items-center justify-between rounded-lg border px-4 py-3 text-left transition", existingM === m.id ? "border-gold-500/60 bg-gold-500/10" : "border-white/10 bg-ink-800 hover:border-gold-500/40")}>
                    <span className="text-sm text-ivory">{m.label}</span>
                    <span className="text-xs text-white/40">{m.template.replace(/_/g, " ")} · {new Date(m.createdAt).toLocaleDateString("en-GB")}</span>
                  </button>
                ))}
              </div>
            )}
            {mMode === "skip" && <p className="mt-4 text-sm text-white/45">No measurements now. The tailor will take them at the fitting stage.</p>}
          </div>
        )}

        {/* STEP 4: price & deposit */}
        {step === 3 && (
          <div>
            <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory"><Wallet size={18} className="text-gold-400" /> Agreed Price & Part Payment</h2>
            <div className="mt-5 grid gap-3.5 sm:grid-cols-2">
              <div><label className="label">Agreed Price (₦) *</label><input className="input" inputMode="decimal" value={price} onChange={(e) => setPrice(e.target.value)} placeholder="e.g. 95000" /></div>
              <div><label className="label">Discount (₦)</label><input className="input" inputMode="decimal" value={discount} onChange={(e) => setDiscount(e.target.value)} /></div>
              <div><label className="label">Part Payment Now (₦)</label><input className="input" inputMode="decimal" value={deposit} onChange={(e) => setDeposit(e.target.value)} placeholder="50% is customary" /></div>
              <div><label className="label">Payment Method</label><select className="input" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}><option value="CASH">Cash</option><option value="POS">POS</option><option value="BANK_TRANSFER">Transfer (verified now)</option></select></div>
            </div>
            <div className="mt-4 rounded-xl border border-gold-500/25 bg-gold-500/5 p-4 text-sm">
              <div className="flex justify-between text-white/60"><span>Order total after discount</span><span className="font-bold text-gold-300">{formatNaira(total)}</span></div>
              <div className="mt-1 flex justify-between text-white/60"><span>Paying now</span><span className="font-bold text-gold-300">{formatNaira(depositNum)}</span></div>
              <div className="mt-1 flex justify-between text-white/60"><span>Balance after payment</span><span className="font-bold text-royal-400">{formatNaira(Math.max(0, total - depositNum))}</span></div>
              <p className="mt-2 text-[11px] text-white/40">The deposit is confirmed instantly, the outfit opens on the production board, and a delivery reminder is scheduled from the date above.</p>
            </div>
            {error && <p className="mt-3 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
          </div>
        )}

        {/* nav */}
        <div className="mt-7 flex items-center justify-between border-t border-white/10 pt-5">
          <button onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0} className="btn-dark btn-sm inline-flex items-center gap-1 border border-white/10 disabled:opacity-30"><ChevronLeft size={14} /> Back</button>
          {step < STEPS.length - 1 ? (
            <button onClick={() => setStep((s) => Math.min(STEPS.length - 1, s + 1))} disabled={!stepValid[step]} className="btn-gold btn-sm inline-flex items-center gap-1 disabled:opacity-40">Continue <ChevronRight size={14} /></button>
          ) : (
            <button onClick={submit} disabled={busy || !stepValid[3]} className="btn-gold inline-flex items-center gap-2 disabled:opacity-40">
              {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />} Create Order{depositNum > 0 ? ` & Collect ${formatNaira(depositNum)}` : ""}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

