"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { cx } from "@/lib/utils";
import { Plus, Pencil, Trash2, Upload, Loader2, X, Eye, EyeOff } from "lucide-react";

type Post = {
  id: string; title: string; slug: string; excerpt: string; content: string;
  category: string; tags: string | null; author: string; published: boolean;
  publishedAt: string; views: number; coverImage: string | null;
};

const CATEGORIES = ["STYLE_GUIDE", "BEHIND_SCENES", "FABRIC_SPOTLIGHT", "LOOKBOOK", "NEWS"];

const EMPTY = {
  id: "", title: "", category: "STYLE_GUIDE", excerpt: "", content: "",
  tags: "", coverImage: "", published: false, author: "",
};

export default function BlogManager({ posts, author }: { posts: Post[]; author: string }) {
  const router = useRouter();
  const [form, setForm] = useState({ ...EMPTY });
  const [showForm, setShowForm] = useState(false);
  const [saving, setSaving] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);

  function openNew() {
    setForm({ ...EMPTY, author });
    setShowForm(true);
    setMsg(null);
  }

  function openEdit(p: Post) {
    setForm({
      id: p.id, title: p.title, category: p.category, excerpt: p.excerpt,
      content: p.content, tags: p.tags ?? "", coverImage: p.coverImage ?? "",
      published: p.published, author: p.author,
    });
    setShowForm(true);
    setMsg(null);
  }

  async function uploadCover(file: File) {
    setUploading(true);
    setMsg(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Upload failed");
      setForm((f) => ({ ...f, coverImage: data.url }));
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
        title: form.title, category: form.category, excerpt: form.excerpt,
        content: form.content, tags: form.tags, coverImage: form.coverImage || null,
        published: form.published,
      };
      const res = form.id
        ? await fetch(`/api/blog/${form.id}`, {
            method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload),
          })
        : await fetch("/api/blog", {
            method: "POST", headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ ...payload, author }),
          });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      setMsg({ ok: true, text: form.id ? "Article updated." : "Article created." });
      setShowForm(false);
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Save failed" });
    } finally {
      setSaving(false);
    }
  }

  async function togglePublish(p: Post) {
    await fetch(`/api/blog/${p.id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ published: !p.published }),
    });
    router.refresh();
  }

  async function remove(p: Post) {
    if (!confirm(`Delete "${p.title}" permanently?`)) return;
    await fetch(`/api/blog/${p.id}`, { method: "DELETE" });
    router.refresh();
  }

  return (
    <div>
      <div className="mt-6 flex flex-wrap items-center gap-3">
        <button onClick={openNew} className="btn-gold"><Plus size={15} /> Write An Article</button>
        {msg && <p className={cx("text-xs", msg.ok ? "text-green-300" : "text-royal-400")}>{msg.text}</p>}
      </div>

      {showForm && (
        <div className="card mt-5 p-6">
          <div className="flex items-center justify-between">
            <h3 className="font-serif text-lg font-bold text-ivory">{form.id ? "Edit Article" : "New Article"}</h3>
            <button onClick={() => setShowForm(false)} aria-label="Close form" className="text-white/50 hover:text-ivory"><X size={16} /></button>
          </div>

          <div className="mt-5 grid gap-4 md:grid-cols-2">
            <div className="md:col-span-2"><label className="label">Title *</label><input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. How To Care For Your Swiss Lace" /></div>
            <div>
              <label className="label">Category</label>
              <select className="input" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c.replace("_", " ")}</option>)}
              </select>
            </div>
            <div><label className="label">Tags (comma separated)</label><input className="input" value={form.tags} onChange={(e) => setForm({ ...form, tags: e.target.value })} placeholder="lace,care guide" /></div>
            <div className="md:col-span-2"><label className="label">Excerpt *</label><textarea className="input min-h-[60px]" value={form.excerpt} onChange={(e) => setForm({ ...form, excerpt: e.target.value })} placeholder="One or two lines shown on the journal grid" /></div>
            <div className="md:col-span-2"><label className="label">Full Article *</label><textarea className="input min-h-[220px] font-mono text-xs" value={form.content} onChange={(e) => setForm({ ...form, content: e.target.value })} placeholder="Write the story. Blank lines create paragraphs." /></div>

            <div className="md:col-span-2">
              <label className="label">Cover image</label>
              {uploading ? (
                <div className="flex items-center gap-3 rounded-xl border border-gold-500/30 bg-gold-500/10 px-4 py-5 text-sm text-gold-300"><Loader2 size={16} className="animate-spin" /> Uploading...</div>
              ) : form.coverImage ? (
                <div className="flex items-center gap-4">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={form.coverImage} alt="Cover preview" className="h-28 w-48 rounded-xl border border-white/10 object-cover object-top" />
                  <button onClick={() => setForm({ ...form, coverImage: "" })} className="text-xs text-white/40 underline hover:text-white/70">Remove cover</button>
                </div>
              ) : (
                <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-white/20 bg-ink-800 px-4 py-6 text-sm text-white/50 transition hover:border-gold-500/50">
                  <Upload size={18} className="text-gold-400" /> Upload a cover photo
                  <input type="file" accept="image/jpeg,image/png,image/webp" className="hidden" onChange={(e) => { const f = e.target.files?.[0]; if (f) uploadCover(f); }} />
                </label>
              )}
            </div>

            <label className="flex items-center gap-2 text-sm text-white/70">
              <input type="checkbox" checked={form.published} onChange={(e) => setForm({ ...form, published: e.target.checked })} className="h-4 w-4 accent-gold-500" />
              Publish immediately (visible on the public journal)
            </label>
          </div>

          <div className="mt-6 flex gap-3">
            <button onClick={save} disabled={saving || !form.title || !form.excerpt || !form.content} className="btn-gold">
              {saving && <Loader2 size={14} className="animate-spin" />} {form.id ? "Save Changes" : "Create Article"}
            </button>
            <button onClick={() => setShowForm(false)} className="btn-dark">Cancel</button>
          </div>
        </div>
      )}

      <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {posts.map((p) => (
          <div key={p.id} className={cx("card overflow-hidden", !p.published && "opacity-70")}>
            {p.coverImage && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={p.coverImage} alt="" className="h-44 w-full object-cover object-top" />
            )}
            <div className="p-5">
              <div className="flex items-center justify-between">
                <span className="badge bg-gold-500/10 text-gold-300">{p.category.replace("_", " ")}</span>
                <span className={cx("badge", p.published ? "bg-green-500/15 text-green-300" : "bg-white/10 text-white/45")}>
                  {p.published ? "Published" : "Draft"}
                </span>
              </div>
              <h3 className="mt-2.5 font-semibold leading-snug text-ivory">{p.title}</h3>
              <p className="mt-1.5 line-clamp-2 text-xs text-white/50">{p.excerpt}</p>
              <p className="mt-2 text-[10px] text-white/35">{p.author} · {p.publishedAt || "not published yet"} · {p.views} reads</p>
              <div className="mt-4 flex gap-2">
                <button onClick={() => openEdit(p)} className="btn-ghost btn-sm flex-1 justify-center"><Pencil size={12} /> Edit</button>
                <button onClick={() => togglePublish(p)} className="btn-dark btn-sm" title={p.published ? "Unpublish" : "Publish"}>
                  {p.published ? <EyeOff size={13} /> : <Eye size={13} />}
                </button>
                <button onClick={() => remove(p)} className="btn-dark btn-sm text-royal-400" title="Delete"><Trash2 size={13} /></button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
