"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";
import { Plus, Check, GraduationCap, Upload, Loader2, X } from "lucide-react";

type EventLite = { id: string; title: string; type: string; mode: string; description: string; facilitator: string; fee: number; capacity: number; startDate: string; endDate: string | null; location: string | null; active: boolean; image?: string | null };

// Photo upload shared by the event form and the page-content editor
export function ImageUploadField({ value, onChange, label, hint }: { value: string; onChange: (url: string) => void; label: string; hint?: string }) {
  const [uploading, setUploading] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  const upload = async (file: File) => {
    setUploading(true);
    setErr(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      onChange(data.url);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Upload failed");
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="sm:col-span-2">
      <label className="label">{label}</label>
      {uploading ? (
        <div className="flex items-center gap-3 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-5 text-sm text-gold-300"><Loader2 size={16} className="animate-spin" /> Uploading...</div>
      ) : value ? (
        <div className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={value} alt="Preview" className="h-28 w-48 rounded-xl border border-white/10 object-cover object-top" />
          <button type="button" onClick={() => onChange("")} className="text-xs text-white/40 underline hover:text-white/70">Remove photo</button>
        </div>
      ) : (
        <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-ink-800 px-4 py-5 text-sm text-white/50 transition hover:border-gold-500/50">
          <Upload size={16} className="text-gold-400" /> {hint || "Upload a photo"}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) upload(f); }} />
        </label>
      )}
      {err && <p className="mt-1.5 text-xs text-royal-400">{err}</p>}
    </div>
  );
}

function EventFields({ form, setForm }: { form: Record<string, string>; setForm: (f: Record<string, string>) => void }) {
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Title</label><input className="input" value={form.title} onChange={set("title")} /></div>
      <div className="sm:col-span-2"><label className="label">Description</label><textarea className="input min-h-20" value={form.description} onChange={set("description")} /></div>
      <div><label className="label">Type</label><select className="input" value={form.type} onChange={set("type")}><option value="SEMINAR">Seminar</option><option value="WORKSHOP">Workshop</option><option value="COURSE">Course</option></select></div>
      <div><label className="label">Mode</label><select className="input" value={form.mode} onChange={set("mode")}><option value="PHYSICAL">Physical</option><option value="VIRTUAL">Virtual</option><option value="HYBRID">Hybrid</option></select></div>
      <div><label className="label">Facilitator</label><input className="input" value={form.facilitator} onChange={set("facilitator")} /></div>
      <div><label className="label">Fee (₦, 0 = free)</label><input className="input" inputMode="decimal" value={form.fee} onChange={set("fee")} /></div>
      <div><label className="label">Capacity</label><input className="input" inputMode="numeric" value={form.capacity} onChange={set("capacity")} /></div>
      <div><label className="label">Start Date</label><input className="input" type="date" value={form.startDate} onChange={set("startDate")} /></div>
      <div><label className="label">End Date (optional)</label><input className="input" type="date" value={form.endDate} onChange={set("endDate")} /></div>
      <div className="sm:col-span-2"><label className="label">Location</label><input className="input" value={form.location} onChange={set("location")} placeholder="Show Room, Otapete, Ilesa" /></div>
      <ImageUploadField label="Event photo (shows on the public academy page)" hint="Upload a class, seminar or piece photo" value={form.image ?? ""} onChange={(url) => setForm({ ...form, image: url })} />
    </div>
  );
}

export function NewEventButton() {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ title: "", description: "", type: "WORKSHOP", mode: "PHYSICAL", facilitator: "", fee: "0", capacity: "50", startDate: "", endDate: "", location: "Show Room, Otapete, Ilesa", image: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud("/api/academy/events", "POST", form);
      setMsg("Saved successfully");
      setTimeout(() => setOpen(false), 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold btn-sm inline-flex items-center gap-1.5"><Plus size={14} /> New Event</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Launch An Academy Event" wide>
        <EventFields form={form} setForm={setForm} />
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Publish event" />
      </Modal>
    </>
  );
}

export function EditEventButton({ event }: { event: EventLite }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({
    title: event.title, description: event.description, type: event.type, mode: event.mode,
    facilitator: event.facilitator, fee: String(event.fee), capacity: String(event.capacity),
    startDate: new Date(event.startDate).toISOString().slice(0, 10),
    endDate: event.endDate ? new Date(event.endDate).toISOString().slice(0, 10) : "",
    location: event.location ?? "",
    image: event.image ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const toggleActive = async () => {
    setBusy(true);
    try {
      await crud(`/api/academy/events/${event.id}`, "PATCH", { active: !event.active });
      setOpen(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const save = async () => {
    setBusy(true);
    try {
      await crud(`/api/academy/events/${event.id}`, "PATCH", form);
      setMsg("Saved successfully");
      setTimeout(() => setOpen(false), 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <EditBtn onClick={() => setOpen(true)} />
      <Modal open={open} onClose={() => setOpen(false)} title={`Edit: ${event.title}`} wide>
        <EventFields form={form} setForm={setForm} />
        <div className="mt-5 flex items-center gap-3">
          <button onClick={save} disabled={busy} className="btn-gold btn-sm disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
          <button onClick={toggleActive} disabled={busy} className="btn-sm rounded-lg border border-white/15 px-3 py-1.5 text-xs font-semibold text-white/60">
            {event.active ? "Retire from public page" : "Re-publish to public page"}
          </button>
          {msg && <span className="text-xs text-emerald-400">{msg}</span>}
        </div>
      </Modal>
    </>
  );
}

type RegLite = { id: string; name: string; email: string; phone: string; paid: boolean; status: string };

export function RegistrationControls({ reg }: { reg: RegLite }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [busy, setBusy] = useState(false);

  const act = async (payload: Record<string, unknown>) => {
    setBusy(true);
    try {
      await crud(`/api/academy/registrations/${reg.id}`, "PATCH", payload);
    } catch {
      // surfaced via router refresh state
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex flex-wrap justify-end gap-1.5">
      <button onClick={() => act({ status: "CONFIRMED" })} disabled={busy || reg.status !== "REGISTERED"} className="badge border border-sky-500/40 bg-sky-500/10 text-sky-300 disabled:opacity-30">Confirm</button>
      <button onClick={() => act({ paid: true })} disabled={busy || reg.paid} className="badge border border-gold-500/40 bg-gold-500/10 text-gold-300 disabled:opacity-30">Mark Paid</button>
      <button onClick={() => act({ status: "ATTENDED" })} disabled={busy || reg.status === "ATTENDED"} className="badge border border-emerald-500/40 bg-emerald-500/10 text-emerald-300 disabled:opacity-30"><Check size={11} /> Attended</button>
    </div>
  );
}
