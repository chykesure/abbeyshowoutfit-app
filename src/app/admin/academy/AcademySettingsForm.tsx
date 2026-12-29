"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Save, ExternalLink } from "lucide-react";
import { ImageUploadField } from "./AcademyControls";
import { cx } from "@/lib/utils";

export type AcademySettingsLite = {
  kicker: string; heroTitle: string; heroBody: string; heroImage: string | null;
  statsLine: string; scholarshipsTitle: string; scholarshipsBody: string;
  ctaTitle: string; ctaBody: string;
};

// Edit everything the public /academy page displays: hero, stats strip,
// scholarships block and closing call-to-action — like the Journal manager.
export default function AcademySettingsForm({ settings }: { settings: AcademySettingsLite }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...settings, heroImage: settings.heroImage ?? "" });
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setForm({ ...form, [k]: e.target.value });

  const save = async () => {
    setSaving(true);
    setMsg(null);
    try {
      const res = await fetch("/api/academy/settings", {
        method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setMsg({ ok: true, text: "Academy page updated — the website now shows your changes." });
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="card mt-6 p-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="font-serif text-lg font-bold text-ivory">Website Page Content</h2>
          <p className="mt-1 text-xs text-white/45">Everything here shows word-for-word on the public Fashion Academy page — no generic text.</p>
        </div>
        <div className="flex items-center gap-3">
          <a href="/academy" target="_blank" rel="noreferrer" className="btn-dark btn-sm inline-flex items-center gap-1.5"><ExternalLink size={13} /> View public page</a>
          <button onClick={() => setOpen((v) => !v)} className="btn-dark btn-sm">{open ? "Hide editor" : "Edit page content"}</button>
        </div>
      </div>

      {open && (
        <div className="mt-6 grid gap-4 md:grid-cols-2">
          <div><label className="label">Small label above the title (kicker)</label><input className="input" value={form.kicker} onChange={set("kicker")} /></div>
          <div><label className="label">Hero title</label><input className="input" value={form.heroTitle} onChange={set("heroTitle")} /></div>
          <div className="md:col-span-2"><label className="label">Hero paragraph</label><textarea className="input min-h-[80px]" value={form.heroBody} onChange={set("heroBody")} /></div>
          <ImageUploadField label="Hero background photo" hint="Upload a wide atelier or classroom photo" value={form.heroImage} onChange={(url) => setForm({ ...form, heroImage: url })} />
          <div className="md:col-span-2"><label className="label">Facts strip (short line under the hero)</label><input className="input" value={form.statsLine} onChange={set("statsLine")} placeholder="Since 2019 · 400+ trained · Physical, hybrid & virtual classes" /></div>
          <div><label className="label">Scholarships heading</label><input className="input" value={form.scholarshipsTitle} onChange={set("scholarshipsTitle")} /></div>
          <div className="md:col-span-2"><label className="label">Scholarships message</label><textarea className="input min-h-[110px]" value={form.scholarshipsBody} onChange={set("scholarshipsBody")} /></div>
          <div><label className="label">Closing call-to-action heading</label><input className="input" value={form.ctaTitle} onChange={set("ctaTitle")} /></div>
          <div className="md:col-span-2"><label className="label">Closing call-to-action message</label><textarea className="input min-h-[70px]" value={form.ctaBody} onChange={set("ctaBody")} /></div>

          <div className="md:col-span-2 flex flex-wrap items-center gap-3">
            <button onClick={save} disabled={saving} className="btn-gold">
              {saving ? <Loader2 size={14} className="animate-spin" /> : <Save size={14} />} Save & Publish To Website
            </button>
            {msg && <p className={cx("text-xs", msg.ok ? "text-green-300" : "text-royal-400")}>{msg.text}</p>}
          </div>
        </div>
      )}
    </div>
  );
}
