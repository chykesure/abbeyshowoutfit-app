"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { formatNaira, cx } from "@/lib/utils";
import { Plus, Pencil, Eye, EyeOff, Upload, Loader2, Sparkles, X, Search } from "lucide-react";

type P = {
  id: string; name: string; sku: string; category: string; price: number;
  comparePrice: number | null; stock: number; featured: boolean; active: boolean;
  image: string | null; description: string | null; sizes: string; colors: string;
  branchId?: string | null;
};

const CATEGORIES = ["SHIRT", "AGBADA", "KAFTAN", "SENATOR", "GOWN", "ANKARA_SET", "SUIT", "BOUBOU", "TWO_PIECE", "KIDS", "ACCESSORIES"];

const EMPTY = {
  id: "", name: "", category: "SHIRT", price: "", comparePrice: "", stock: "10",
  description: "", sizes: "S,M,L,XL,XXL", colors: "", image: "", featured: false, branchId: "",
};

export default function ProductManager({ products, branches }: { products: P[]; branches: { id: string; name: string }[] }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...EMPTY });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [query, setQuery] = useState("");

  // live search across name, SKU, category and colour
  const q = query.trim().toLowerCase();
  const visible = q
    ? products.filter((p) =>
        [p.name, p.sku, p.category, p.colors]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(q))
      )
    : products;

  function openNew() {
    setForm({ ...EMPTY });
    setShowForm(true);
    setMsg(null);
  }

  function openEdit(p: P) {
    setForm({
      id: p.id, name: p.name, category: p.category, price: String(p.price),
      comparePrice: p.comparePrice ? String(p.comparePrice) : "", stock: String(p.stock),
      description: p.description ?? "", sizes: p.sizes, colors: p.colors,
      image: p.image ?? "", featured: p.featured, branchId: p.branchId ?? "",
    });
    setShowForm(true);
    setMsg(null);
  }

  async function uploadImage(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/products/image", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      const chosen = data.retouched || data.original;
      setForm((f) => ({ ...f, image: chosen }));
      setMsg({
        ok: true,
        text: data.retouched
          ? "Snapshot retouched and staged on a mannequin by AI. Preview it below."
          : (data.warning || "Photo saved."),
      });
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Upload failed" });
    } finally {
      setUploading(false);
    }
  }

  async function save() {
    setSaving(true);
    setMsg(null);
    try {
      const payload = {
        name: form.name, category: form.category, price: Number(form.price),
        comparePrice: form.comparePrice ? Number(form.comparePrice) : null,
        stock: Number(form.stock), description: form.description, sizes: form.sizes,
        colors: form.colors, image: form.image || null, featured: form.featured,
        branchId: form.branchId || null,
      };
      const res = form.id
        ? await fetch(`/api/products/${form.id}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
          })
        : await fetch("/api/products", {
            method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setMsg({ ok: true, text: form.id ? "Product updated." : "Product published to the shop." });
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  async function toggleActive(p: P) {
    await fetch(`/api/products/${p.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ active: !p.active }),
    });
    router.refresh();
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={openNew} className="btn-gold"><Plus size={15} /> New Product</button>
        {msg && <p className={cx("text-xs", msg.ok ? "text-green-300" : "text-royal-400")}>{msg.text}</p>}
      </div>

      {showForm && (
        <div className="card mt-5 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-ivory">{form.id ? "Edit Product" : "Publish A New Piece"}</h3>
            <button onClick={() => setShowForm(false)} aria-label="Close form" className="text-white/50 hover:text-ivory"><X size={16} /></button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2">
              <label className="label">Snapshot, AI will place it on a mannequin</label>
              {uploading ? (
                <div className="flex items-center gap-3 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-6 text-sm text-gold-300">
                  <Loader2 size={18} className="animate-spin" /> Retouching on a mannequin, please hold...
                </div>
              ) : form.image ? (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.image} alt="Product preview" className="h-40 w-32 rounded-xl border border-white/10 object-cover object-top" />
                  <div className="text-xs text-white/50">
                    <p className="flex items-center gap-1.5 text-gold-300"><Sparkles size={13} /> Studio-ready preview</p>
                    <button onClick={() => setForm({ ...form, image: "" })} className="mt-2 text-white/40 underline hover:text-white/70">Remove image</button>
                  </div>
                </div>
              ) : (
                <label className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-ink-800 px-4 py-8 text-center text-sm text-white/50 transition hover:border-gold-500/50">
                  <Upload size={20} className="text-gold-400" />
                  Tap to upload a photo of the garment (JPG or PNG, up to 10MB)
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadImage(f); }} />
                </label>
              )}
            </div>

            <div className="md:col-span-2"><label className="label">Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Palm Print Resort Shirt, Orange" /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
              </select>
            </div>
            <div><label className="label">Price (₦) *</label><input type="number" className="input" value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} placeholder="18500" /></div>
            <div><label className="label">Compare-at price (optional)</label><input type="number" className="input" value={form.comparePrice} onChange={(e) => setForm({ ...form, comparePrice: e.target.value })} placeholder="22000" /></div>
            <div><label className="label">Stock (pieces)</label><input type="number" className="input" value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} /></div>
            <div><label className="label">Sizes (comma separated)</label><input className="input" value={form.sizes} onChange={(e) => setForm({ ...form, sizes: e.target.value })} /></div>
            <div><label className="label">Branch</label><select className="input" value={form.branchId} onChange={(e) => setForm({ ...form, branchId: e.target.value })}><option value="">Show Room (HQ)</option>{branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}</select></div>
            <div><label className="label">Colours (comma separated)</label><input className="input" value={form.colors} onChange={(e) => setForm({ ...form, colors: e.target.value })} placeholder="Green, Black" /></div>
            <div className="md:col-span-2"><label className="label">Description</label><textarea className="input min-h-[80px]" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Fabric, fit and finishing details" /></div>
            <label className="flex items-center gap-2 text-sm text-white/70">
              <input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} className="h-4 w-4 accent-gold-500" />
              Feature on the homepage (Royal Pick)
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button onClick={save} disabled={saving || !form.name || !form.price} className="btn-gold">
              {saving && <Loader2 size={14} className="animate-spin" />} {form.id ? "Save Changes" : "Publish To Shop"}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-dark">Cancel</button>
          </div>
        </div>
      )}

      <div className="card mt-6 overflow-hidden p-0">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 px-5 py-4">
          <div className="flex w-full max-w-sm items-center gap-2 overflow-hidden rounded-lg border border-white/15 bg-ink-800 focus-within:border-gold-500/60">
            <span className="pl-3 text-white/40"><Search size={15} /></span>
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search products by name, SKU, category..."
              className="w-full bg-transparent py-2.5 pr-3 text-sm text-ivory placeholder:text-white/35 focus:outline-none"
            />
            {query && (
              <button onClick={() => setQuery("")} className="pr-3 text-white/40 hover:text-ivory" aria-label="Clear search"><X size={14} /></button>
            )}
          </div>
          <p className="text-xs text-white/40">{visible.length} of {products.length} product(s)</p>
        </div>
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Product</th><th>Photo</th><th>Category</th><th>Price</th><th>Stock</th><th>Status</th><th>Actions</th></tr></thead>
            <tbody>
              {visible.length === 0 ? (
                <tr><td colSpan={7} className="py-10 text-center text-sm text-white/40">{products.length === 0 ? "No products yet. Click “New Product” to publish your first piece." : `No product matches “${query}”.`}</td></tr>
              ) : visible.map((p) => (
                <tr key={p.id} className={p.active ? "" : "opacity-50"}>
                  <td className="font-medium text-ivory/90">{p.name}<br /><span className="font-mono text-[10px] text-white/35">{p.sku}</span></td>
                  <td>
                    {p.image ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={p.image} alt="" className="h-12 w-10 rounded-md border border-white/10 object-cover object-top" />
                    ) : (
                      <span className="text-[10px] text-white/30">No photo</span>
                    )}
                  </td>
                  <td className="text-white/55">{p.category.replace("_", " ")}</td>
                  <td>{formatNaira(p.price)}</td>
                  <td><span className={cx("badge", p.stock === 0 ? "bg-royal-500/15 text-royal-400" : p.stock <= 5 ? "bg-gold-500/15 text-gold-300" : "bg-green-500/15 text-green-300")}>{p.stock} pcs</span></td>
                  <td><span className={cx("badge", p.active ? "bg-green-500/15 text-green-300" : "bg-white/10 text-white/45")}>{p.active ? "Live" : "Hidden"}</span></td>
                  <td>
                    <div className="flex gap-1.5">
                      <button onClick={() => openEdit(p)} className="rounded-md border border-white/10 p-1.5 text-white/60 transition hover:border-gold-500/50 hover:text-gold-400" title="Edit"><Pencil size={14} /></button>
                      <button onClick={() => toggleActive(p)} className="rounded-md border border-white/10 p-1.5 text-white/60 transition hover:border-gold-500/50 hover:text-gold-400" title={p.active ? "Hide from shop" : "Show in shop"}>
                        {p.active ? <EyeOff size={14} /> : <Eye size={14} />}
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
