"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatNaira, formatDate, cx } from "@/lib/utils";
import { ChevronDown, ChevronUp, Copy, Check, MessageCircle, Trash2, Users } from "lucide-react";

type Member = {
  id: string; name: string; phone: string; gender: string | null; styleNote: string | null;
  shoulder: number | null; chest: number | null; waist: number | null; hip: number | null;
  sleeveLen: number | null; length: number | null; orderNo: string | null; paid: boolean; createdAt: Date | string;
};

type Group = {
  id: string; code: string; eventName: string; eventDate: Date | string | null; clothingType: string;
  fabricNote: string | null; colorTheme: string | null; organizerName: string; organizerPhone: string;
  deadline: Date | string | null; bulkPrice: number | null; status: string; notes: string | null;
  members: Member[];
};

const STATUS_STYLE: Record<string, string> = {
  OPEN: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  CLOSED: "border-gold-500/40 bg-gold-500/10 text-gold-300",
  FULFILLED: "border-sky-500/40 bg-sky-500/10 text-sky-300",
};

export default function AsoEbiControls({ groups }: { groups: Group[] }) {
  const router = useRouter();
  const [openId, setOpenId] = useState<string | null>(groups[0]?.id ?? null);
  const [priceDraft, setPriceDraft] = useState<Record<string, string>>({});
  const [copied, setCopied] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  const patch = async (id: string, body: Record<string, unknown>, note?: string) => {
    const res = await fetch(`/api/asoebi/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json();
    setMsg(res.ok ? note ?? "Saved." : data.error ?? "Could not save.");
    if (res.ok) router.refresh();
    setTimeout(() => setMsg(null), 3000);
  };

  const removeGroup = async (id: string, name: string) => {
    if (!window.confirm(`Delete "${name}" and all its members? This cannot be undone.`)) return;
    const res = await fetch(`/api/asoebi/${id}`, { method: "DELETE" });
    setMsg(res.ok ? "Group deleted." : "Could not delete.");
    if (res.ok) router.refresh();
    setTimeout(() => setMsg(null), 3000);
  };

  const copyCode = (code: string) => {
    navigator.clipboard.writeText(code);
    setCopied(code);
    setTimeout(() => setCopied(null), 2000);
  };

  return (
    <div className="mt-8 space-y-4">
      {msg && <p className="rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">{msg}</p>}

      {groups.map((g) => {
        const open = openId === g.id;
        const paid = g.members.filter((m) => m.paid).length;
        return (
          <div key={g.id} className="card overflow-hidden p-0">
            <button onClick={() => setOpenId(open ? null : g.id)} className="flex w-full flex-wrap items-center gap-3 px-5 py-4 text-left">
              {open ? <ChevronUp size={16} className="text-gold-400" /> : <ChevronDown size={16} className="text-white/40" />}
              <span className="font-mono text-xs font-bold text-gold-300">{g.code}</span>
              <span className="font-serif text-base font-bold text-ivory">{g.eventName}</span>
              <span className="text-xs text-white/45">{g.clothingType.replace("_", " ")}{g.colorTheme ? ` · ${g.colorTheme}` : ""}</span>
              <span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", STATUS_STYLE[g.status] ?? "")}>{g.status}</span>
              <span className="ml-auto flex items-center gap-1.5 text-xs text-white/50"><Users size={13} className="text-gold-400" /> {g.members.length} member{g.members.length === 1 ? "" : "s"} · {paid} paid</span>
            </button>

            {open && (
              <div className="border-t border-white/10 px-5 py-5">
                <div className="grid gap-4 text-sm md:grid-cols-4">
                  <div><p className="text-[10px] uppercase tracking-wider text-white/40">Organizer</p><p className="mt-1 text-ivory/85">{g.organizerName}</p><p className="text-xs text-white/50">{g.organizerPhone}</p></div>
                  <div><p className="text-[10px] uppercase tracking-wider text-white/40">Event date</p><p className="mt-1 text-ivory/85">{formatDate(g.eventDate)}</p><p className="text-xs text-white/50">Deadline: {formatDate(g.deadline)}</p></div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/40">Bulk price per member</p>
                    <div className="mt-1 flex gap-2">
                      <input className="input h-9 w-32 py-1" placeholder="e.g. 45000" value={priceDraft[g.id] ?? (g.bulkPrice != null ? String(g.bulkPrice) : "")} onChange={(e) => setPriceDraft({ ...priceDraft, [g.id]: e.target.value })} />
                      <button onClick={() => patch(g.id, { bulkPrice: priceDraft[g.id] === "" ? null : priceDraft[g.id] }, "Bulk price saved.")} className="btn-gold px-3 py-1 text-xs">Save</button>
                    </div>
                    {g.bulkPrice != null && <p className="mt-1 text-xs text-gold-300">{formatNaira(g.bulkPrice)} × {g.members.length} = {formatNaira(g.bulkPrice * g.members.length)}</p>}
                  </div>
                  <div>
                    <p className="text-[10px] uppercase tracking-wider text-white/40">Status</p>
                    <select className="input mt-1 h-9 py-1" value={g.status} onChange={(e) => patch(g.id, { status: e.target.value }, "Status updated.")}>
                      {["OPEN", "CLOSED", "FULFILLED"].map((s) => <option key={s} value={s}>{s}</option>)}
                    </select>
                  </div>
                </div>

                {(g.fabricNote || g.notes) && (
                  <p className="mt-3 text-xs text-white/45">{g.fabricNote ? `Fabric: ${g.fabricNote}` : ""}{g.notes ? ` · Notes: ${g.notes}` : ""}</p>
                )}

                <div className="mt-4 flex flex-wrap gap-2.5">
                  <button onClick={() => copyCode(g.code)} className="btn-ghost flex items-center gap-2 px-3.5 py-2 text-xs">
                    {copied === g.code ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />} {copied === g.code ? "Copied" : "Copy join code"}
                  </button>
                  <a
                    href={`https://wa.me/${g.organizerPhone.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(`Hello ${g.organizerName}, this is Abbeyshowoutfit concerning your Aso-Ebi group "${g.eventName}" (${g.code}). We have ${g.members.length} member(s) joined so far.`)}`}
                    target="_blank" rel="noreferrer"
                    className="btn-ghost flex items-center gap-2 px-3.5 py-2 text-xs text-emerald-300"
                  >
                    <MessageCircle size={13} /> WhatsApp organizer
                  </a>
                  <button onClick={() => removeGroup(g.id, g.eventName)} className="flex items-center gap-2 rounded-lg border border-royal-500/40 px-3.5 py-2 text-xs text-royal-400 transition hover:bg-royal-500/10">
                    <Trash2 size={13} /> Delete group
                  </button>
                </div>

                {/* members table */}
                <div className="mt-5 overflow-x-auto">
                  {g.members.length === 0 ? (
                    <p className="rounded-lg border border-dashed border-white/10 px-4 py-6 text-center text-sm text-white/40">No members yet — share the join code with the party.</p>
                  ) : (
                    <table className="table-lux">
                      <thead>
                        <tr>
                          <th>Member</th><th>Phone</th><th>Measurements (in)</th><th>Style note</th><th>Paid</th><th className="text-right">WhatsApp</th>
                        </tr>
                      </thead>
                      <tbody>
                        {g.members.map((m) => (
                          <tr key={m.id}>
                            <td className="font-medium text-ivory/85">{m.name}<span className="ml-1.5 text-[10px] text-white/35">{m.gender ?? ""}</span></td>
                            <td className="text-white/60">{m.phone}</td>
                            <td className="text-xs text-white/55">
                              {[
                                m.shoulder && `sh ${m.shoulder}`, m.chest && `${m.gender === "FEMALE" ? "bust" : "ch"} ${m.chest}`,
                                m.waist && `wa ${m.waist}`, m.hip && `hip ${m.hip}`, m.sleeveLen && `sl ${m.sleeveLen}`, m.length && `len ${m.length}`,
                              ].filter(Boolean).join(" · ") || "not provided"}
                            </td>
                            <td className="text-xs text-white/50">{m.styleNote ?? "-"}</td>
                            <td>
                              <button
                                onClick={async () => {
                                  await fetch(`/api/asoebi/${g.id}`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ memberId: m.id, paid: !m.paid }) });
                                  router.refresh();
                                }}
                                className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider transition", m.paid ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-white/15 text-white/45 hover:border-gold-500/40")}
                              >
                                {m.paid ? "Paid" : "Unpaid"}
                              </button>
                            </td>
                            <td className="text-right">
                              <a
                                href={`https://wa.me/${m.phone.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(`Hello ${m.name.split(" ")[0]}, this is Abbeyshowoutfit about your "${g.eventName}" aso-ebi outfit. We have your measurements and will invite you for fitting at our ${g.clothingType ? "Ilesa showroom" : "showroom"}.`)}`}
                                target="_blank" rel="noreferrer"
                                className="inline-flex text-emerald-300 hover:text-emerald-200"
                                title="WhatsApp member"
                              >
                                <MessageCircle size={15} />
                              </a>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
