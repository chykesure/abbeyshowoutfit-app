"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, UserPlus, Crown } from "lucide-react";

export default function RegisterPage() {
  const router = useRouter();
  const [form, setForm] = useState({ name: "", email: "", phone: "", password: "" });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const set = (k: string, v: string) => setForm((f) => ({ ...f, [k]: v }));

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/register", {
        method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(form),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Registration failed");
      router.push("/account");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Registration failed");
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-ink-950 px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-ink-900 p-8 shadow-card sm:p-10">
        <div className="text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abbeyshowoutfit" className="mx-auto h-20 w-auto rounded-lg" />
          <h1 className="mt-4 font-serif text-2xl font-black text-ivory">Create Your Account</h1>
          <p className="mt-1.5 text-sm text-white/50">Track orders, store measurements, earn loyalty crowns.</p>
        </div>
        <form onSubmit={submit} className="mt-7 space-y-4">
          <div><label className="label">Full Name</label><input required className="input" value={form.name} onChange={(e) => set("name", e.target.value)} placeholder="e.g. Chiamaka Okoro" /></div>
          <div><label className="label">Email</label><input type="email" required className="input" value={form.email} onChange={(e) => set("email", e.target.value)} placeholder="you@email.com" /></div>
          <div><label className="label">Phone / WhatsApp</label><input required className="input" value={form.phone} onChange={(e) => set("phone", e.target.value)} placeholder="+234 800 000 0000" /></div>
          <div><label className="label">Password (min 6 chars)</label><input type="password" required minLength={6} className="input" value={form.password} onChange={(e) => set("password", e.target.value)} placeholder="••••••••" /></div>
          {error && <p className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
          <button type="submit" disabled={loading} className="btn-gold w-full py-3.5">
            {loading ? <Loader2 size={16} className="animate-spin" /> : <><UserPlus size={16} /> Create Account</>}
          </button>
        </form>
        <p className="mt-4 text-center text-sm text-white/50">
          Already registered? <Link href="/login" className="text-gold-400 underline">Sign in</Link>
        </p>
        <p className="mt-5 flex items-center justify-center gap-1.5 text-center text-[11px] text-white/35"><Crown size={12} className="text-gold-500" /> Staff? Use the demo accounts on the <Link href="/login" className="text-gold-400 underline">login page</Link>.</p>
      </div>
    </div>
  );
}
