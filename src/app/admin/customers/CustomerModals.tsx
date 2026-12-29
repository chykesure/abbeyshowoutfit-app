"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";
import { UserPlus } from "lucide-react";

type Customer = {
  id: string; name: string; phone: string; whatsapp: string | null; email: string | null;
  gender: string | null; city: string | null; address: string | null; notes: string | null; loyaltyTier: string;
};

const EMPTY = { name: "", phone: "", whatsapp: "", email: "", gender: "", city: "", address: "", notes: "", loyaltyTier: "BRONZE" };

export function EditCustomerButton({ customer }: { customer: Customer }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState({
    name: customer.name, phone: customer.phone, whatsapp: customer.whatsapp ?? "",
    email: customer.email ?? "", gender: customer.gender ?? "", city: customer.city ?? "",
    address: customer.address ?? "", notes: customer.notes ?? "", loyaltyTier: customer.loyaltyTier,
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      const m = await crud(`/api/customers/${customer.id}`, "PATCH", form);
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
      <Modal open={open} onClose={() => setOpen(false)} title={`Edit ${customer.name}`}>
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Name</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Phone</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">WhatsApp</label><input className="input" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Gender</label><select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="">Prefer not to say</option><option value="MALE">Male</option><option value="FEMALE">Female</option></select></div>
          <div><label className="label">Loyalty Tier</label><select className="input" value={form.loyaltyTier} onChange={(e) => setForm({ ...form, loyaltyTier: e.target.value })}>{["BRONZE", "SILVER", "GOLD", "PLATINUM"].map((t) => <option key={t}>{t}</option>)}</select></div>
          <div><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Private Notes</label><textarea className="input min-h-16" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} /></div>
        </div>
        <SaveBar busy={busy} msg={msg} onSave={save} />
      </Modal>
    </>
  );
}

export function NewCustomerButton() {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud("/api/customers", "POST", form);
      setMsg("Saved successfully");
      setForm(EMPTY);
      setTimeout(() => setOpen(false), 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold btn-sm inline-flex items-center gap-1.5"><UserPlus size={14} /> New Customer</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Add A Customer Profile">
        <div className="grid gap-3.5 sm:grid-cols-2">
          <div><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} /></div>
          <div><label className="label">Phone *</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
          <div><label className="label">WhatsApp</label><input className="input" value={form.whatsapp} onChange={(e) => setForm({ ...form, whatsapp: e.target.value })} /></div>
          <div><label className="label">Email</label><input className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
          <div><label className="label">Gender</label><select className="input" value={form.gender} onChange={(e) => setForm({ ...form, gender: e.target.value })}><option value="">Prefer not to say</option><option value="MALE">Male</option><option value="FEMALE">Female</option></select></div>
          <div><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} /></div>
          <div className="sm:col-span-2"><label className="label">Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
        </div>
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Create customer" />
      </Modal>
    </>
  );
}
