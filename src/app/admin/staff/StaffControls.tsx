"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Power, Pencil, UserCog } from "lucide-react";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";
import { MODULE_LABELS, MODULE_GROUPS, type ModuleKey } from "@/lib/permissions";

export function StaffActiveToggle({ userId, active }: { userId: string; active: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const toggle = async () => {
    setBusy(true);
    await fetch(`/api/staff/${userId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !active }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <button onClick={toggle} disabled={busy} className={active ? "btn-dark btn-sm text-royal-400" : "btn-gold btn-sm"} title={active ? "Deactivate" : "Activate"}>
      {busy ? <Loader2 size={12} className="animate-spin" /> : <><Power size={12} /> {active ? "Deactivate" : "Activate"}</>}
    </button>
  );
}

type RoleOption = { key: string; name: string };

type StaffLite = { id: string; name: string; email: string; phone: string | null; role: string; branchId: string | null };

/** Per-staff fine-tuning: grant extra modules or revoke role defaults, on top of the role */
export function AccessButton({ staff, roleModules, grants, revokes }: {
  staff: { id: string; name: string };
  roleModules: ModuleKey[];
  grants: ModuleKey[];
  revokes: ModuleKey[];
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [state, setState] = useState<Record<string, "inherit" | "grant" | "revoke">>(() => {
    const init: Record<string, "inherit" | "grant" | "revoke"> = {};
    for (const m of Object.keys(MODULE_LABELS)) init[m] = grants.includes(m as ModuleKey) ? "grant" : revokes.includes(m as ModuleKey) ? "revoke" : "inherit";
    return init;
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const set = (m: string, v: "inherit" | "grant" | "revoke") => setState((s) => ({ ...s, [m]: v }));

  const save = async () => {
    setBusy(true);
    try {
      const grants2 = Object.keys(MODULE_LABELS).filter((m) => state[m] === "grant");
      const revokes2 = Object.keys(MODULE_LABELS).filter((m) => state[m] === "revoke");
      const res = await fetch(`/api/staff/${staff.id}/permissions`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ grants: grants2, revokes: revokes2 }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Failed");
      setMsg("Saved successfully");
      setTimeout(() => { setOpen(false); router.refresh(); }, 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const changed = Object.keys(MODULE_LABELS).filter((m) => state[m] !== "inherit").length;

  return (
    <>
      <EditBtn onClick={() => setOpen(true)} label="Access" />
      <Modal open={open} onClose={() => setOpen(false)} title={`Access Fine-Tuning · ${staff.name}`} wide>
        <p className="text-sm leading-relaxed text-white/55">
          Role default: <span className="font-semibold text-gold-300">{roleModules.length === 0 ? "no modules" : `${roleModules.length} module(s)`}</span>.
          Grant extra modules beyond the role, or revoke role modules for this person only. Takes effect next time they open a page.
        </p>
        <div className="mt-4 grid gap-3 sm:grid-cols-2">
          {MODULE_GROUPS.map((g) => (
            <div key={g.title} className="rounded-lg border border-white/10 bg-ink-800/60 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-500">{g.title}</p>
              <div className="mt-2 space-y-1.5">
                {g.keys.map((m) => {
                  const isDefault = roleModules.includes(m);
                  return (
                    <div key={m} className="flex items-center gap-2 rounded-md px-2 py-1">
                      <span className="flex-1 text-sm text-white/70">
                        {MODULE_LABELS[m]}
                        {isDefault && <span className="ml-1.5 rounded bg-white/10 px-1 py-px text-[9px] uppercase text-white/40">role</span>}
                      </span>
                      <div className="flex overflow-hidden rounded-md border border-white/10">
                        {(["revoke", "inherit", "grant"] as const).map((v) => (
                          <button key={v} onClick={() => set(m, v)}
                            className={`px-2 py-1 text-[10px] font-semibold capitalize transition ${state[m] === v
                              ? v === "grant" ? "bg-emerald-500/25 text-emerald-300" : v === "revoke" ? "bg-royal-500/30 text-royal-400" : "bg-white/15 text-ivory"
                              : "bg-ink-900 text-white/35 hover:text-white/70"}`}
                            title={v === "inherit" ? "Use the role default" : v === "grant" ? "Grant beyond the role" : "Block even if the role has it"}>
                            {v === "inherit" ? "Role" : v === "grant" ? "+" : "\u2212"}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-3 text-xs text-white/40">&ldquo;Role&rdquo; follows the role&rsquo;s switch · <span className="text-emerald-400">+</span> personal grant · <span className="text-royal-400">&minus;</span> personal revoke. {changed > 0 && <span className="text-gold-300">{changed} override(s) set.</span>}</p>
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Save access" />
      </Modal>
    </>
  );
}

export function EditStaffButton({ staff, branches, canEdit, roleOptions }: { staff: StaffLite; branches: Array<{ id: string; name: string }>; canEdit: boolean; roleOptions: RoleOption[] }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: staff.name, email: staff.email, phone: staff.phone ?? "",
    role: staff.role, branchId: staff.branchId ?? "", password: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      const payload: Record<string, string> = { name: form.name, phone: form.phone, role: form.role, branchId: form.branchId };
      if (form.password) payload.password = form.password;
      await crud(`/api/staff/${staff.id}`, "PATCH", payload);
      setMsg("Saved successfully");
      setForm({ ...form, password: "" });
      setTimeout(() => setOpen(false), 700);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <EditBtn onClick={() => setOpen(true)} label={canEdit ? "Edit" : "View"} />
      <Modal open={open} onClose={() => setOpen(false)} title={`${staff.name} · ${staff.role.replace(/_/g, " ")}`}>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Full Name</label><input className="input" disabled={!canEdit} value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Email (login)</label><input className="input" disabled value={form.email} /></div>
          <div><label className="label">Phone</label><input className="input" disabled={!canEdit} value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Role</label><select className="input" disabled={!canEdit} value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roleOptions.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></div>
          <div><label className="label">Branch</label><select className="input" disabled={!canEdit} value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}><option value="">Unassigned</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div><label className="label">Reset Password (optional)</label><input className="input" disabled={!canEdit} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder="min 6 characters" /></div>
        </div>
        {!canEdit && <p className="mt-3 text-xs text-white/40">Only the Managing Director or General Manager can edit staff records.</p>}
        {canEdit && <SaveBar busy={busy} msg={msg} onSave={save} />}
      </Modal>
    </>
  );
}

export function NewStaffButton({ branches, roleOptions }: { branches: Array<{ id: string; name: string }>; roleOptions: RoleOption[] }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({ name: "", email: "", phone: "", role: "SALES_OFFICER", branchId: "", password: "abbey2025" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud("/api/staff", "POST", form);
      setMsg("Saved successfully");
      setForm({ name: "", email: "", phone: "", role: "SALES_OFFICER", branchId: "", password: "abbey2025" });
      setTimeout(() => setOpen(false), 700);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold btn-sm inline-flex items-center gap-1.5"><UserCog size={14} /> Onboard Staff</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Onboard A Staff Member" wide>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Login Email *</label><input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Role</label><select className="input" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>{roleOptions.map((r) => <option key={r.key} value={r.key}>{r.name}</option>)}</select></div>
          <div><label className="label">Branch</label><select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}><option value="">Head office</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
          <div><label className="label">Temporary Password</label><input className="input" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
        </div>
        <p className="mt-3 text-[11px] text-white/40">Share the temporary password privately and ask the new staff member to change it after first login. Fine-tune their module access with the &ldquo;Access&rdquo; button after onboarding.</p>
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Onboard staff" />
      </Modal>
    </>
  );
}
