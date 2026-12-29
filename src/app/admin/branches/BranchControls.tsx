"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";

type Branch = {
  id: string; name: string; code: string; address: string; city: string; state: string;
  phone: string; email: string | null; active: boolean;
};

export function EditBranchButton({ branch }: { branch: Branch }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: branch.name, address: branch.address, city: branch.city, state: branch.state,
    phone: branch.phone, email: branch.email ?? "", active: branch.active,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud(`/api/branches/${branch.id}`, "PATCH", form);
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
      <Modal open={open} onClose={() => setOpen(false)} title={`Edit ${branch.name}`} wide>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div className="sm:col-span-2"><label className="label">Branch Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Street Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">State</label><input className="input" value={form.state} onChange={(e) => setForm({ ...form, state: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <label className="flex items-center gap-2.5 text-sm text-ivory/80">
            <input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} className="h-4 w-4 accent-gold-500" />
            Branch is active (visible to customers and selectable on orders)
          </label>
        </div>
        <SaveBar busy={busy} msg={msg} onSave={save} />
      </Modal>
    </>
  );
}
