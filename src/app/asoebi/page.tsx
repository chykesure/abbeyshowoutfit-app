"use client";

import { useState } from "react";
import Link from "next/link";
import { formatNaira, COMPANY, cx } from "@/lib/utils";
import { Users, Copy, Check, PartyPopper, CalendarDays, Scissors, MessageCircle, Search } from "lucide-react";

type GroupInfo = {
  code: string; eventName: string; eventDate: string | null; clothingType: string;
  fabricNote: string | null; colorTheme: string | null; deadline: string | null;
  bulkPrice: number | null; status: string; memberCount: number;
};

const CLOTHING_TYPES = ["AGBADA", "SENATOR", "GOWN", "ANKARA_SET", "KAFTAN", "SUIT", "OTHER"];

export default function AsoEbiPage() {
  const [mode, setMode] = useState<"create" | "join">("create");

  // create form
  const [c, setC] = useState({ eventName: "", eventDate: "", clothingType: "AGBADA", fabricNote: "", colorTheme: "", organizerName: "", organizerPhone: "", deadline: "", notes: "" });
  const [created, setCreated] = useState<{ code: string; message: string } | null>(null);
  const [cBusy, setCBusy] = useState(false);
  const [cErr, setCErr] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);

  // join form
  const [j, setJ] = useState({ code: "", name: "", phone: "", gender: "MALE", styleNote: "", shoulder: "", chest: "", waist: "", hip: "", sleeveLen: "", length: "" });
  const [group, setGroup] = useState<GroupInfo | null>(null);
  const [joined, setJoined] = useState<string | null>(null);
  const [jBusy, setJBusy] = useState(false);
  const [jErr, setJErr] = useState<string | null>(null);

  const create = async () => {
    setCErr(null);
    if (!c.eventName || !c.organizerName || !c.organizerPhone) {
      setCErr("Event name, your name and phone number are required.");
      return;
    }
    setCBusy(true);
    try {
      const res = await fetch("/api/asoebi", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(c) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not open the group");
      setCreated({ code: data.group.code, message: data.message });
    } catch (e) {
      setCErr(e instanceof Error ? e.message : "Could not open the group");
    } finally {
      setCBusy(false);
    }
  };

  const lookup = async () => {
    setJErr(null);
    setGroup(null);
    if (!j.code) { setJErr("Enter the join code from your organizer."); return; }
    setJBusy(true);
    try {
      const res = await fetch(`/api/asoebi?code=${encodeURIComponent(j.code.trim())}`);
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Group not found");
      setGroup(data.group);
    } catch (e) {
      setJErr(e instanceof Error ? e.message : "Group not found");
    } finally {
      setJBusy(false);
    }
  };

  const join = async () => {
    setJErr(null);
    if (!j.name || !j.phone) { setJErr("Your name and phone number are required."); return; }
    setJBusy(true);
    try {
      const res = await fetch("/api/asoebi/join", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: j.code.trim(), name: j.name, phone: j.phone, gender: j.gender, styleNote: j.styleNote,
          shoulder: j.shoulder || null, chest: j.chest || null, waist: j.waist || null,
          hip: j.hip || null, sleeveLen: j.sleeveLen || null, length: j.length || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not join");
      setJoined(data.message);
    } catch (e) {
      setJErr(e instanceof Error ? e.message : "Could not join");
    } finally {
      setJBusy(false);
    }
  };

  const input = "input";
  const label = "label";

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-14">
        {/* hero */}
        <div className="mx-auto max-w-3xl text-center">
          <p className="kicker">Uniform Orders, Zero Wahala</p>
          <h1 className="mt-3 font-serif text-4xl font-black leading-tight text-ivory sm:text-5xl">
            Aso-Ebi <span className="gold-text">Group Orders</span>
          </h1>
          <p className="mt-5 leading-relaxed text-white/60">
            One code for the whole party. The organizer opens the group, every member joins with their own style and
            measurements, and the house cuts, stitches and delivers everyone&apos;s outfit together — matched fabrics,
            matched colours, on one deadline.
          </p>
        </div>

        {/* mode switch */}
        <div className="mx-auto mt-10 flex w-fit rounded-xl border border-white/10 bg-ink-950 p-1">
          <button onClick={() => setMode("create")} className={cx("flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition", mode === "create" ? "bg-gold-500/15 text-gold-300" : "text-white/50 hover:text-ivory")}>
            <PartyPopper size={15} /> I am the organizer
          </button>
          <button onClick={() => setMode("join")} className={cx("flex items-center gap-2 rounded-lg px-5 py-2.5 text-sm font-medium transition", mode === "join" ? "bg-gold-500/15 text-gold-300" : "text-white/50 hover:text-ivory")}>
            <Users size={15} /> I have a join code
          </button>
        </div>

        {/* ================= CREATE ================= */}
        {mode === "create" && (
          <div className="mx-auto mt-10 max-w-3xl">
            {created ? (
              <div className="card p-8 text-center">
                <Check size={40} className="mx-auto text-emerald-400" />
                <h2 className="mt-4 font-serif text-2xl font-bold text-ivory">Your group is live!</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/60">{created.message}</p>
                <div className="mx-auto mt-6 flex w-fit items-center gap-3 rounded-xl border border-gold-500/40 bg-gold-500/10 px-6 py-4">
                  <span className="font-mono text-xl font-bold tracking-wider text-gold-300">{created.code}</span>
                  <button
                    onClick={() => { navigator.clipboard.writeText(created.code); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
                    className="rounded-lg border border-white/10 p-2 text-white/60 transition hover:text-gold-300"
                    aria-label="Copy join code"
                  >
                    {copied ? <Check size={15} className="text-emerald-400" /> : <Copy size={15} />}
                  </button>
                </div>
                <a
                  href={`https://wa.me/?text=${encodeURIComponent(`You are invited to our Aso-Ebi order with Abbeyshowoutfit! Join code: ${created.code}. Open ${COMPANY.socials.whatsapp.startsWith("http") ? "the Abbeyshowoutfit website Aso-Ebi page" : "/asoebi on abbeyshowoutfit.com"} and submit your measurements before the deadline.`)}`}
                  target="_blank" rel="noreferrer"
                  className="mt-6 inline-flex items-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 px-5 py-2.5 text-sm font-medium text-emerald-300"
                >
                  <MessageCircle size={15} /> Share the code on WhatsApp
                </a>
                <p className="mt-6 text-xs text-white/40">The house has been notified and will call you ({c.organizerPhone}) to agree the bulk price and fabric arrangements.</p>
              </div>
            ) : (
              <div className="card p-6 sm:p-8">
                <h2 className="font-serif text-xl font-bold text-ivory">Open your group <span className="text-gold-400">— it takes one minute</span></h2>
                {cErr && <p className="mt-4 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{cErr}</p>}
                <div className="mt-5 grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2"><label className={label}>Event / occasion *</label><input className={input} value={c.eventName} onChange={(e) => setC({ ...c, eventName: e.target.value })} placeholder="e.g. Tolu & Kunle's wedding, Ilesa" /></div>
                  <div>
                    <label className={label}>Uniform type *</label>
                    <select className={input} value={c.clothingType} onChange={(e) => setC({ ...c, clothingType: e.target.value })}>
                      {CLOTHING_TYPES.map((t) => <option key={t} value={t}>{t.replace("_", " ")}</option>)}
                    </select>
                  </div>
                  <div><label className={label}>Colour theme</label><input className={input} value={c.colorTheme} onChange={(e) => setC({ ...c, colorTheme: e.target.value })} placeholder="e.g. Wine & gold" /></div>
                  <div><label className={label}>Event date</label><input type="date" className={input} value={c.eventDate} onChange={(e) => setC({ ...c, eventDate: e.target.value })} /></div>
                  <div><label className={label}>Member order deadline</label><input type="date" className={input} value={c.deadline} onChange={(e) => setC({ ...c, deadline: e.target.value })} /></div>
                  <div><label className={label}>Your name *</label><input className={input} value={c.organizerName} onChange={(e) => setC({ ...c, organizerName: e.target.value })} placeholder="e.g. Mrs. Adaeze" /></div>
                  <div><label className={label}>Your phone *</label><input className={input} value={c.organizerPhone} onChange={(e) => setC({ ...c, organizerPhone: e.target.value })} placeholder="+234 ..." /></div>
                  <div className="sm:col-span-2"><label className={label}>Fabric arrangement</label><input className={input} value={c.fabricNote} onChange={(e) => setC({ ...c, fabricNote: e.target.value })} placeholder="e.g. Uniform aso-oke provided by me, or house should source lace" /></div>
                  <div className="sm:col-span-2"><label className={label}>Notes for the house</label><textarea className={cx(input, "min-h-20")} value={c.notes} onChange={(e) => setC({ ...c, notes: e.target.value })} placeholder="Anything else — number of members expected, embroidery style..." /></div>
                </div>
                <button onClick={create} disabled={cBusy} className="btn-gold mt-6 w-full py-3.5">
                  {cBusy ? "Opening your group..." : <><Scissors size={16} /> Open My Aso-Ebi Group</>}
                </button>
                <p className="mt-3 text-center text-[11px] text-white/40">Free to open — the house calls you to quote a bulk price before any payment.</p>
              </div>
            )}
          </div>
        )}

        {/* ================= JOIN ================= */}
        {mode === "join" && (
          <div className="mx-auto mt-10 max-w-3xl">
            {joined ? (
              <div className="card p-8 text-center">
                <Check size={40} className="mx-auto text-emerald-400" />
                <h2 className="mt-4 font-serif text-2xl font-bold text-ivory">You are on the list!</h2>
                <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-white/60">{joined}</p>
                <Link href="/shop" className="btn-gold mt-6 px-6 py-2.5">Browse The Collection While You Wait</Link>
              </div>
            ) : (
              <div className="card p-6 sm:p-8">
                <h2 className="font-serif text-xl font-bold text-ivory">Join your group</h2>
                <p className="mt-1.5 text-sm text-white/50">Ask your organizer for the join code (it looks like ASO-WEDDING-7K2X).</p>
                {jErr && <p className="mt-4 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{jErr}</p>}
                <div className="mt-5 flex gap-2.5">
                  <input className={input} value={j.code} onChange={(e) => setJ({ ...j, code: e.target.value })} placeholder="ASO-XXXXXXX-XXXX" />
                  <button onClick={lookup} disabled={jBusy} className="btn-gold flex shrink-0 items-center gap-2 px-5">
                    <Search size={15} /> {jBusy ? "..." : "Find"}
                  </button>
                </div>

                {group && (
                  <>
                    <div className="mt-6 rounded-xl border border-gold-500/25 bg-gold-500/5 p-5">
                      <h3 className="font-serif text-lg font-bold text-ivory">{group.eventName}</h3>
                      <div className="mt-3 grid gap-2 text-sm text-white/60 sm:grid-cols-2">
                        <p className="flex items-center gap-2"><Scissors size={14} className="text-gold-400" /> {group.clothingType.replace("_", " ")}{group.colorTheme ? ` · ${group.colorTheme}` : ""}</p>
                        {group.eventDate && <p className="flex items-center gap-2"><CalendarDays size={14} className="text-gold-400" /> Event: {new Date(group.eventDate).toDateString()}</p>}
                        {group.deadline && <p className="flex items-center gap-2"><CalendarDays size={14} className="text-gold-400" /> Order deadline: {new Date(group.deadline).toDateString()}</p>}
                        <p className="flex items-center gap-2"><Users size={14} className="text-gold-400" /> {group.memberCount} member{group.memberCount === 1 ? "" : "s"} joined</p>
                        {group.bulkPrice && <p className="flex items-center gap-2 text-gold-300"><PartyPopper size={14} className="text-gold-400" /> {formatNaira(group.bulkPrice)} per member</p>}
                        {group.fabricNote && <p className="sm:col-span-2 text-xs text-white/45">Fabric: {group.fabricNote}</p>}
                      </div>
                    </div>

                    <div className="mt-6 grid gap-4 sm:grid-cols-2">
                      <div><label className={label}>Your name *</label><input className={input} value={j.name} onChange={(e) => setJ({ ...j, name: e.target.value })} /></div>
                      <div><label className={label}>Your phone *</label><input className={input} value={j.phone} onChange={(e) => setJ({ ...j, phone: e.target.value })} placeholder="+234 ..." /></div>
                      <div>
                        <label className={label}>Gender</label>
                        <select className={input} value={j.gender} onChange={(e) => setJ({ ...j, gender: e.target.value })}>
                          <option value="MALE">Male</option>
                          <option value="FEMALE">Female</option>
                        </select>
                      </div>
                      <div><label className={label}>Style within the uniform</label><input className={input} value={j.styleNote} onChange={(e) => setJ({ ...j, styleNote: e.target.value })} placeholder="e.g. short sleeves, with cap" /></div>
                      <p className="sm:col-span-2 mt-1 text-xs font-semibold uppercase tracking-wider text-gold-500">Quick measurements (inches) — full fitting comes later</p>
                      <div><label className={label}>Shoulder</label><input type="number" step="0.5" className={input} value={j.shoulder} onChange={(e) => setJ({ ...j, shoulder: e.target.value })} /></div>
                      <div><label className={label}>{j.gender === "FEMALE" ? "Bust" : "Chest"}</label><input type="number" step="0.5" className={input} value={j.chest} onChange={(e) => setJ({ ...j, chest: e.target.value })} /></div>
                      <div><label className={label}>Waist</label><input type="number" step="0.5" className={input} value={j.waist} onChange={(e) => setJ({ ...j, waist: e.target.value })} /></div>
                      <div><label className={label}>Hip</label><input type="number" step="0.5" className={input} value={j.hip} onChange={(e) => setJ({ ...j, hip: e.target.value })} /></div>
                      <div><label className={label}>Sleeve length</label><input type="number" step="0.5" className={input} value={j.sleeveLen} onChange={(e) => setJ({ ...j, sleeveLen: e.target.value })} /></div>
                      <div><label className={label}>{j.gender === "FEMALE" ? "Gown length" : "Shirt length"}</label><input type="number" step="0.5" className={input} value={j.length} onChange={(e) => setJ({ ...j, length: e.target.value })} /></div>
                    </div>
                    <button onClick={join} disabled={jBusy} className="btn-gold mt-6 w-full py-3.5">
                      {jBusy ? "Joining..." : <><Users size={16} /> Join This Group Order</>}
                    </button>
                    <p className="mt-3 text-center text-[11px] text-white/40">Measurements optional — you can also visit the Show Room at Otapete for a free fitting.</p>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* how it works */}
        <div className="mx-auto mt-16 grid max-w-4xl gap-4 md:grid-cols-3">
          {[
            { n: "1", t: "Organizer opens the group", d: "One minute: event, uniform type, colour theme. A join code is generated instantly." },
            { n: "2", t: "Members join with the code", d: "Everybody submits their own style and quick measurements from their phone — no group chat confusion." },
            { n: "3", t: "The house delivers together", d: "Bulk production on one deadline, fittings at either Ilesa branch, dispatch to every member." },
          ].map((s) => (
            <div key={s.n} className="card p-6">
              <span className="font-serif text-3xl font-black text-gold-500/50">{s.n}</span>
              <h3 className="mt-2 font-serif font-bold text-ivory">{s.t}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-white/50">{s.d}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
