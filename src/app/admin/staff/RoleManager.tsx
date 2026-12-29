"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, Plus, Pencil, Trash2, Lock, Users } from "lucide-react";
import { Modal, SaveBar, useCrud } from "../CrudUi";
import { MODULE_GROUPS, MODULE_LABELS, type ModuleKey } from "@/lib/permissions";

export type RoleRow = {
  id: string; key: string; name: string; description: string | null;
  isSystem: boolean; modules: ModuleKey[]; staffCount: number;
};

// the two super roles can never lose these switches (anti-lockout guard)
const LOCKED_FOR = ["MANAGING_DIRECTOR", "GENERAL_MANAGER"];
const ALWAYS_ON: ModuleKey[] = ["staff", "dashboard"];

export default function RoleManager({ initialRoles, canDelete }: { initialRoles: RoleRow[]; canDelete: boolean }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [roles, setRoles] = useState<RoleRow[]>(initialRoles);
  const [editing, setEditing] = useState<RoleRow | null>(null); // role being edited
  const [creating, setCreating] = useState(false);

  useEffect(() => setRoles(initialRoles), [initialRoles]);

  return (
    <div>
      <div className="mt-10 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-serif text-xl font-bold text-ivory">Role Manager</h2>
          <p className="mt-1 text-sm text-white/50">Every role is a set of module switches. Edit a built-in role, or design your own — changes apply to everyone holding the role the moment they are saved.</p>
        </div>
        <button onClick={() => setCreating(true)} className="btn-gold btn-sm shrink-0"><Plus size={14} /> New Custom Role</button>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {roles.map((role) => (
          <div key={role.id} className="card flex flex-col p-5">
            <div className="flex items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="flex items-center gap-2 font-serif text-base font-bold text-ivory">
                  <ShieldCheck size={15} className="shrink-0 text-gold-400" />
                  <span className="truncate">{role.name}</span>
                </p>
                <p className="mt-1 text-[11px] text-white/40">
                  <span className="inline-flex items-center gap-1"><Users size={11} /> {role.staffCount} staff</span>
                  {role.description && <span> · {role.description}</span>}
                </p>
              </div>
              <span className={`badge shrink-0 ${role.isSystem ? "bg-gold-500/10 text-gold-300" : "bg-royal-500/15 text-royal-400"}`}>
                {role.isSystem ? "Built-in" : "Custom"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {role.modules.length === 0 && <span className="text-xs italic text-white/35">No modules — this role sees nothing</span>}
              {role.modules.map((m) => (
                <span key={m} className="rounded-md bg-white/5 px-2 py-0.5 text-[10px] font-medium text-white/60">{MODULE_LABELS[m]}</span>
              ))}
            </div>
            <div className="mt-4 flex gap-2 border-t border-white/5 pt-3">
              <button onClick={() => setEditing(role)} className="btn-dark btn-sm flex-1"><Pencil size={12} /> Edit Access</button>
              {!role.isSystem && canDelete && (
                <button onClick={() => removeRole(role)} className="btn-dark btn-sm text-royal-400" title="Delete this custom role"><Trash2 size={12} /></button>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* edit an existing role */}
      {editing && (
        <RoleForm
          role={editing}
          onClose={() => setEditing(null)}
          onSaved={() => { setEditing(null); router.refresh(); }}
        />
      )}
      {/* create a new custom role */}
      {creating && (
        <RoleForm
          role={null}
          onClose={() => setCreating(false)}
          onSaved={() => { setCreating(false); router.refresh(); }}
        />
      )}
    </div>
  );

  async function removeRole(role: RoleRow) {
    if (!window.confirm(`Delete the "${role.name}" role? Reassign its ${role.staffCount} staff member(s) first if any.`)) return;
    try {
      await crud(`/api/roles/${role.id}`, "DELETE");
    } catch (e) {
      window.alert(e instanceof Error ? e.message : "Could not delete the role");
    }
  }
}

function RoleForm({ role, onClose, onSaved }: { role: RoleRow | null; onClose: () => void; onSaved: () => void }) {
  const [name, setName] = useState(role?.name ?? "");
  const [description, setDescription] = useState(role?.description ?? "");
  const [selected, setSelected] = useState<Set<string>>(new Set(role?.modules ?? []));
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const locked = role ? LOCKED_FOR.includes(role.key) : false;
  const toggle = (m: string) => {
    if (locked && ALWAYS_ON.includes(m as ModuleKey)) return; // anti-lockout switches are pinned
    const next = new Set(selected);
    if (next.has(m)) next.delete(m); else next.add(m);
    setSelected(next);
  };

  const save = async () => {
    setBusy(true);
    try {
      const payload = locked
        ? { description, modules: [...new Set([...selected, ...ALWAYS_ON])] }
        : { name, description, modules: [...selected] };
      const res = await fetch(role ? `/api/roles/${role.id}` : "/api/roles", {
        method: role ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error ?? "Could not save the role");
      onSaved();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <Modal open onClose={onClose} title={role ? `Edit ${role.name}` : "Design A New Role"} wide>
      {!role && (
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Role Name *</label><input className="input" placeholder="e.g. HR Manager, Marketer" value={name} onChange={(e) => setName(e.target.value)} /></div>
          <div><label className="label">Short Description</label><input className="input" placeholder="e.g. Runs recruitment and staff welfare" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
        </div>
      )}
      {role && (
        <div className="mb-1"><label className="label">Short Description</label><input className="input" placeholder="What does this role do?" value={description} onChange={(e) => setDescription(e.target.value)} /></div>
      )}

      <p className="mt-4 mb-2 text-xs font-semibold uppercase tracking-wider text-stone2">Module switches — tick what this role may open</p>
      <div className="grid gap-3 sm:grid-cols-2">
        {MODULE_GROUPS.map((g) => (
          <div key={g.title} className="rounded-lg border border-white/10 bg-ink-800/60 p-3">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-500">{g.title}</p>
            <div className="mt-2 space-y-1.5">
              {g.keys.map((m) => {
                const on = selected.has(m);
                const pinned = locked && ALWAYS_ON.includes(m);
                return (
                  <label key={m} className={`flex cursor-pointer items-center gap-2.5 rounded-md px-2 py-1.5 text-sm transition ${on ? "bg-gold-500/10 text-ivory" : "text-white/55 hover:bg-white/5"}`}>
                    <input type="checkbox" checked={on} onChange={() => toggle(m)} disabled={pinned} className="h-4 w-4 accent-[#d4a017]" />
                    <span className="flex-1">{MODULE_LABELS[m]}</span>
                    {pinned && <Lock size={12} className="text-gold-400" />}
                  </label>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      {locked && (
        <p className="mt-3 flex items-center gap-1.5 text-xs text-gold-400"><Lock size={12} /> MD and GM must always keep Staff & Roles + Executive Dashboard so the business can never be locked out.</p>
      )}
      <SaveBar busy={busy} msg={msg} onSave={save} saveLabel={role ? "Save changes" : "Create role"} />
    </Modal>
  );
}
