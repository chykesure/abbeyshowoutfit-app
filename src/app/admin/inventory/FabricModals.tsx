"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";
import { Plus } from "lucide-react";

type Fabric = {
  id: string; name: string; code: string; type: string; color: string; unit: string;
  quantity: number; reorderLevel: number; unitPrice: number; supplierId: string | null;
};

const TYPES = ["ANKARA", "LACE", "ASO_OKE", "SILK", "COTTON", "WOOL", "GEORGE", "CHIFFON", "DAMASK", "LINEN"];

function FabricForm({ form, setForm }: { form: Record<string, string>; setForm: (f: Record<string, string>) => void }) {
  const set = (k: string) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => setForm({ ...form, [k]: e.target.value });
  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div><label className="label">Fabric Name</label><input className="input" value={form.name} onChange={set("name")} /></div>
      <div><label className="label">Type</label><select className="input" value={form.type} onChange={set("type")}>{TYPES.map((t) => <option key={t}>{t.replace("_", "-")}</option>)}</select></div>
      <div><label className="label">Colour</label><input className="input" value={form.color} onChange={set("color")} /></div>
      <div><label className="label">Unit</label><input className="input" value={form.unit} onChange={set("unit")} placeholder="yards" /></div>
      <div><label className="label">Stock Quantity</label><input className="input" inputMode="decimal" value={form.quantity} onChange={set("quantity")} /></div>
      <div><label className="label">Reorder Level</label><input className="input" inputMode="decimal" value={form.reorderLevel} onChange={set("reorderLevel")} /></div>
      <div><label className="label">Unit Price (₦)</label><input className="input" inputMode="decimal" value={form.unitPrice} onChange={set("unitPrice")} /></div>
    </div>
  );
}

export function EditFabricButton({ fabric }: { fabric: Fabric }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({
    name: fabric.name, type: fabric.type, color: fabric.color, unit: fabric.unit,
    quantity: String(fabric.quantity), reorderLevel: String(fabric.reorderLevel), unitPrice: String(fabric.unitPrice),
    movementType: "ADJUSTMENT", movementNote: "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      const m = await crud(`/api/fabrics/${fabric.id}`, "PATCH", form);
      setMsg(m === "Saved successfully" ? "Saved, stock movement logged" : m);
      setTimeout(() => setOpen(false), 700);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <EditBtn onClick={() => setOpen(true)} label="Edit / Adjust" />
      <Modal open={open} onClose={() => setOpen(false)} title={`${fabric.name} · ${fabric.code}`} wide>
        <FabricForm form={form} setForm={setForm} />
        <div className="mt-3 grid gap-3.5 sm:grid-cols-2">
          <div>
            <label className="label">Movement Type</label>
            <select className="input" value={form.movementType} onChange={(e) => setForm({ ...form, movementType: e.target.value })}>
              <option value="IN">Stock delivery (IN)</option>
              <option value="OUT">Fabric used (OUT)</option>
              <option value="ADJUSTMENT">Correction (ADJUSTMENT)</option>
            </select>
          </div>
          <div><label className="label">Movement Note</label><input className="input" value={form.movementNote} onChange={(e) => setForm({ ...form, movementNote: e.target.value })} placeholder="supplier delivery, used for order…" /></div>
        </div>
        <p className="mt-2 text-[11px] text-white/35">Changing the stock quantity records a movement in the ledger, so the store history stays honest.</p>
        <SaveBar busy={busy} msg={msg} onSave={save} />
      </Modal>
    </>
  );
}

export function NewFabricButton() {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ name: "", type: "ANKARA", color: "", unit: "yards", quantity: "0", reorderLevel: "10", unitPrice: "0" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud("/api/fabrics", "POST", form);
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
      <button onClick={() => setOpen(true)} className="btn-gold btn-sm inline-flex items-center gap-1.5"><Plus size={14} /> New Fabric Line</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Register A New Fabric">
        <FabricForm form={form} setForm={setForm} />
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Create fabric line" />
      </Modal>
    </>
  );
}
