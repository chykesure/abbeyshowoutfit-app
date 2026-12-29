"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime, cx } from "@/lib/utils";
import {
  Settings2, BellRing, Save, Loader2, CheckCircle2, Phone, AlertTriangle,
  CalendarClock, MessageSquare, ShieldCheck,
} from "lucide-react";
import type { ReminderOrderDTO } from "@/lib/reminders";

type Settings = {
  firstReminderDays: number;
  finalReminderDays: number;
  notifyRoles: string;
  autoNotify: boolean;
  messageTemplate: string;
};

const ROLE_OPTIONS = [
  { key: "PRODUCTION_MANAGER", label: "Production Manager" },
  { key: "TAILOR", label: "Tailors" },
  { key: "BRANCH_MANAGER", label: "Branch Managers" },
  { key: "MANAGING_DIRECTOR", label: "Managing Director" },
  { key: "GENERAL_MANAGER", label: "General Manager" },
  { key: "SALES_OFFICER", label: "Sales Officers" },
];

const URGENCY_META: Record<string, { label: string; cls: string }> = {
  OVERDUE: { label: "OVERDUE", cls: "bg-royal-500/15 text-royal-400 border-royal-500/40" },
  TODAY: { label: "DUE TODAY", cls: "bg-royal-500/15 text-royal-400 border-royal-500/40" },
  FINAL: { label: "FINAL CALL", cls: "bg-gold-500/15 text-gold-300 border-gold-500/40" },
  FIRST: { label: "REMINDER WINDOW", cls: "bg-white/10 text-white/60 border-white/15" },
};

export default function RemindersClient({
  settings: initial,
  needsAttention,
  inFirstWindow,
  horizon,
  userName,
}: {
  settings: Settings;
  needsAttention: ReminderOrderDTO[];
  inFirstWindow: ReminderOrderDTO[];
  horizon: ReminderOrderDTO[];
  userName: string;
}) {
  const router = useRouter();
  const [form, setForm] = useState<Settings>(initial);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [showSettings, setShowSettings] = useState(needsAttention.length === 0 && inFirstWindow.length === 0);
  const [marked, setMarked] = useState<Record<string, boolean>>({});

  const saveSettings = async () => {
    setSaving(true); setSaved(false);
    try {
      const res = await fetch("/api/reminders/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not save");
      setSaved(true);
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not save settings");
    } finally {
      setSaving(false);
    }
  };

  const markContacted = async (orderId: string, channel: string) => {
    try {
      const res = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, kind: "MANUAL", channel, note: `Customer contacted by ${userName}` }),
      });
      if (!res.ok) throw new Error("Could not record");
      setMarked((m) => ({ ...m, [orderId]: true }));
      router.refresh();
    } catch (err) {
      alert(err instanceof Error ? err.message : "Could not record reminder");
    }
  };

  const toggleRole = (key: string) => {
    const set = new Set(form.notifyRoles.split(",").map((r) => r.trim()).filter(Boolean));
    if (set.has(key)) set.delete(key); else set.add(key);
    setForm({ ...form, notifyRoles: Array.from(set).join(",") });
  };

  const orderCard = (r: ReminderOrderDTO) => {
    const meta = URGENCY_META[r.urgency];
    const contacted = marked[r.id] || r.logs.some((l) => l.kind === "MANUAL");
    return (
      <div key={r.id} className={cx("card p-5", r.urgency === "OVERDUE" || r.urgency === "TODAY" ? "border-royal-500/50" : "")}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2.5">
            <span className="font-mono text-sm font-bold text-gold-400">{r.orderNo}</span>
            {r.priority === "EXPRESS" && <span className="badge bg-royal-500/15 text-royal-400">EXPRESS</span>}
          </div>
          <span className={cx("rounded-full border px-3 py-1 text-[10px] font-bold tracking-wider", meta.cls)}>
            {r.daysLeft < 0 ? `OVERDUE BY ${Math.abs(r.daysLeft)} DAY(S)` : r.daysLeft === 0 ? "DUE TODAY" : `${meta.label} · ${r.daysLeft} DAY(S) LEFT`}
          </span>
        </div>
        <p className="mt-3 text-base font-semibold text-ivory">{r.customerName}</p>
        <p className="text-xs text-white/45">{r.item} · delivery {new Date(r.deliveryDate).toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "short", year: "numeric" })} · {r.customerPhone}</p>
        {r.logs.length > 0 && (
          <p className="mt-2 text-[11px] text-white/40">
            {r.logs.length} reminder event(s), last: {r.logs[0].kind === "MANUAL" ? "customer contacted" : "auto alert"} · {formatDateTime(r.logs[0].createdAt)}
          </p>
        )}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <a href={r.waLink} target="_blank" rel="noopener noreferrer" className="btn-sm inline-flex items-center gap-1.5 rounded-lg bg-[#25D366] px-3 py-2 text-xs font-bold text-white transition hover:brightness-110">
            <MessageSquare size={13} /> WhatsApp Customer
          </a>
          <a href={`tel:${r.customerPhone.replace(/\s/g, "")}`} className="btn-sm inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-ink-800 px-3 py-2 text-xs font-semibold text-ivory transition hover:border-gold-500/50">
            <Phone size={13} /> Call
          </a>
          <button
            onClick={() => markContacted(r.id, "WHATSAPP")}
            disabled={contacted}
            className={cx("btn-sm inline-flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition", contacted ? "cursor-default bg-emerald-500/15 text-emerald-400" : "btn-gold")}
          >
            {contacted ? <><CheckCircle2 size={13} /> Contacted</> : <><BellRing size={13} /> Mark As Reminded</>}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="mt-6 space-y-8">
      {/* settings panel */}
      <div className="card p-6">
        <button onClick={() => setShowSettings((v) => !v)} className="flex w-full items-center justify-between">
          <span className="flex items-center gap-2.5 font-serif text-lg font-bold text-ivory">
            <Settings2 size={18} className="text-gold-400" /> Reminder Settings
          </span>
          <span className="text-xs text-white/40">{showSettings ? "hide" : "show"}</span>
        </button>
        {showSettings && (
          <div className="mt-5 grid gap-6 lg:grid-cols-2">
            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label">First reminder (days before delivery)</label>
                  <input type="number" min={0} max={60} className="input" value={form.firstReminderDays}
                    onChange={(e) => setForm({ ...form, firstReminderDays: Number(e.target.value) })} />
                </div>
                <div>
                  <label className="label">Final call (days before delivery)</label>
                  <input type="number" min={0} max={form.firstReminderDays} className="input" value={form.finalReminderDays}
                    onChange={(e) => setForm({ ...form, finalReminderDays: Number(e.target.value) })} />
                </div>
              </div>
              <div>
                <p className="label">Who gets alerted</p>
                <div className="mt-1.5 grid grid-cols-2 gap-2">
                  {ROLE_OPTIONS.map((r) => {
                    const on = form.notifyRoles.split(",").map((x) => x.trim()).includes(r.key);
                    return (
                      <button key={r.key} onClick={() => toggleRole(r.key)}
                        className={cx("flex items-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition",
                          on ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : "border-white/10 bg-ink-800 text-white/50 hover:text-ivory")}>
                        {on ? <ShieldCheck size={13} /> : <CalendarClock size={13} />} {r.label}
                      </button>
                    );
                  })}
                </div>
              </div>
              <label className="flex cursor-pointer items-center gap-3 rounded-lg border border-white/10 bg-ink-800 px-4 py-3">
                <input type="checkbox" checked={form.autoNotify} onChange={(e) => setForm({ ...form, autoNotify: e.target.checked })} className="h-4 w-4 accent-gold-500" />
                <span className="text-sm text-ivory/85">Automatically raise in-app notifications when an order enters the window</span>
              </label>
            </div>
            <div className="flex flex-col">
              <label className="label">WhatsApp message template</label>
              <textarea className="input mt-0 min-h-[120px] flex-1 resize-y text-sm" value={form.messageTemplate}
                onChange={(e) => setForm({ ...form, messageTemplate: e.target.value })} />
              <p className="mt-1.5 text-[11px] text-white/35">
                Placeholders: {"{customer}"} {"{item}"} {"{orderNo}"} {"{date}"} — filled automatically for every order.
              </p>
              <div className="mt-3 flex items-center gap-3">
                <button onClick={saveSettings} disabled={saving} className="btn-gold inline-flex items-center gap-2">
                  {saving ? <Loader2 size={15} className="animate-spin" /> : <Save size={15} />} Save Settings
                </button>
                {saved && <span className="flex items-center gap-1.5 text-xs text-emerald-400"><CheckCircle2 size={14} /> Saved</span>}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* needs attention */}
      <section>
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory">
          <AlertTriangle size={18} className="text-royal-400" /> Reach These Customers Now
        </h2>
        <p className="mt-1 text-sm text-white/45">Overdue, due today, or inside the final-call window.</p>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {needsAttention.length === 0
            ? <p className="card p-6 text-sm text-white/40">Nothing urgent. Every promised delivery is comfortably on schedule.</p>
            : needsAttention.map(orderCard)}
        </div>
      </section>

      {/* first window */}
      <section>
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory">
          <BellRing size={18} className="text-gold-400" /> In The Reminder Window
        </h2>
        <p className="mt-1 text-sm text-white/45">Due within {form.firstReminderDays} day(s): good moment to confirm availability and balance.</p>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {inFirstWindow.length === 0
            ? <p className="card p-6 text-sm text-white/40">No deliveries inside the {form.firstReminderDays}-day window right now.</p>
            : inFirstWindow.map(orderCard)}
        </div>
      </section>

      {/* horizon */}
      <section>
        <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory">
          <CalendarClock size={18} className="text-gold-400" /> On The Horizon
        </h2>
        <p className="mt-1 text-sm text-white/45">Next promised deliveries beyond the reminder window.</p>
        <div className="mt-4 grid gap-4 xl:grid-cols-2">
          {horizon.length === 0
            ? <p className="card p-6 text-sm text-white/40">No future deliveries scheduled yet.</p>
            : horizon.map(orderCard)}
        </div>
      </section>
    </div>
  );
}
