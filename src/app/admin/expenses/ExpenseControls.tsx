"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Modal, EditBtn, SaveBar, useCrud } from "../CrudUi";
import { Plus, Trash2, Pencil } from "lucide-react";

type Expense = { id: string; description: string; category: string; amount: number; date: string; branchId: string | null };
type BranchLite = { id: string; name: string };

const CATEGORIES = ["RENT", "SALARIES", "UTILITIES", "MATERIALS", "EQUIPMENT", "MARKETING", "TRANSPORT", "MISC"];

function ExpenseFields({ form, setForm, branches }: { form: Record<string, string>; setForm: (f: Record<string, string>) => void; branches: BranchLite[] }) {
  return (
    <div className="grid gap-3.5 sm:grid-cols-2">
      <div className="sm:col-span-2"><label className="label">Description</label><input className="input" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} /></div>
      <div><label className="label">Category</label><select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>{CATEGORIES.map((c) => <option key={c}>{c.replace("_", " ")}</option>)}</select></div>
      <div><label className="label">Amount (₦)</label><input className="input" inputMode="decimal" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} /></div>
      <div><label className="label">Date</label><input className="input" type="date" value={form.date} onChange={(e) => setForm({ ...form, date: e.target.value })} /></div>
      <div><label className="label">Branch</label><select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}><option value="">Head office / shared</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
    </div>
  );
}

export function NewExpenseButton({ branches }: { branches: BranchLite[] }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({ description: "", category: "MATERIALS", amount: "", date: new Date().toISOString().slice(0, 10), branchId: "" });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud("/api/expenses", "POST", form);
      setMsg("Saved successfully");
      setForm({ description: "", category: "MATERIALS", amount: "", date: new Date().toISOString().slice(0, 10), branchId: "" });
      setTimeout(() => setOpen(false), 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button onClick={() => setOpen(true)} className="btn-gold btn-sm inline-flex items-center gap-1.5"><Plus size={14} /> Record Expense</button>
      <Modal open={open} onClose={() => setOpen(false)} title="Book An Expense">
        <ExpenseFields form={form} setForm={setForm} branches={branches} />
        <SaveBar busy={busy} msg={msg} onSave={save} saveLabel="Record expense" />
      </Modal>
    </>
  );
}

export function ExpenseRowControls({ expense, branches }: { expense: Expense; branches: BranchLite[] }) {
  const router = useRouter();
  const crud = useCrud(() => router.refresh());
  const [open, setOpen] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [form, setForm] = useState<Record<string, string>>({
    description: expense.description, category: expense.category, amount: String(expense.amount),
    date: new Date(expense.date).toISOString().slice(0, 10), branchId: expense.branchId ?? "",
  });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const save = async () => {
    setBusy(true);
    try {
      await crud(`/api/expenses/${expense.id}`, "PATCH", form);
      setMsg("Saved successfully");
      setTimeout(() => setOpen(false), 600);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  const remove = async () => {
    setBusy(true);
    try {
      await crud(`/api/expenses/${expense.id}`, "DELETE");
      setConfirming(false);
      setOpen(false);
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <div className="flex justify-end gap-1.5">
        <button onClick={() => setOpen(true)} className="badge border border-gold-500/40 bg-gold-500/10 text-gold-300 transition hover:bg-gold-500/20"><Pencil size={11} /> Edit</button>
        <button onClick={() => setOpen(true)} className="badge border border-royal-500/40 bg-royal-500/10 text-royal-400 transition hover:bg-royal-500/20"><Trash2 size={11} /> Delete</button>
      </div>
      <Modal open={open} onClose={() => { setOpen(false); setConfirming(false); }} title="Edit Expense">
        <ExpenseFields form={form} setForm={setForm} branches={branches} />
        {confirming ? (
          <div className="mt-5 rounded-lg border border-royal-500/40 bg-royal-500/10 p-3">
            <p className="text-sm text-royal-300">Delete “{expense.description}” ({expense.amount.toLocaleString()} naira) from the ledger? This cannot be undone.</p>
            <div className="mt-3 flex gap-2">
              <button onClick={remove} disabled={busy} className="btn-sm rounded-lg bg-royal-500 px-3 py-1.5 text-xs font-bold text-white">Yes, delete it</button>
              <button onClick={() => setConfirming(false)} className="btn-sm rounded-lg border border-white/15 px-3 py-1.5 text-xs text-white/60">Keep it</button>
            </div>
          </div>
        ) : (
          <div className="mt-5 flex items-center gap-3">
            <button onClick={save} disabled={busy} className="btn-gold btn-sm disabled:opacity-40">{busy ? "Saving…" : "Save changes"}</button>
            <button onClick={() => setConfirming(true)} className="btn-sm rounded-lg border border-royal-500/50 px-3 py-1.5 text-xs font-semibold text-royal-400">Delete entry</button>
            {msg && <span className="text-xs text-emerald-400">{msg}</span>}
          </div>
        )}
      </Modal>
    </>
  );
}
