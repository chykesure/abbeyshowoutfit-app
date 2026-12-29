"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { formatNaira, cx } from "@/lib/utils";
import { Search, ShoppingCart, Users, Package2, Layers } from "lucide-react";

type Results = {
  orders: Array<{ id: string; orderNo: string; status: string; total: number; type: string; customer: { name: string; phone: string } }>;
  customers: Array<{ id: string; name: string; phone: string; email: string | null; loyaltyTier: string }>;
  products: Array<{ id: string; name: string; sku: string; price: number; stock: number }>;
  fabrics: Array<{ id: string; name: string; code: string; quantity: number }>;
};

const EMPTY: Results = { orders: [], customers: [], products: [], fabrics: [] };

export default function AdminSearchPage() {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<Results>(EMPTY);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => { inputRef.current?.focus(); }, []);

  useEffect(() => {
    if (q.trim().length < 2) { setResults(EMPTY); setSearched(false); return; }
    const t = setTimeout(async () => {
      const res = await fetch(`/api/admin/search?q=${encodeURIComponent(q.trim())}`);
      if (res.ok) { setResults(await res.json()); setSearched(true); }
    }, 250);
    return () => clearTimeout(t);
  }, [q]);

  const total = results.orders.length + results.customers.length + results.products.length + results.fabrics.length;

  return (
    <div>
      <div>
        <p className="kicker">Everything, One Box</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Global <span className="gold-text">Search</span> <Search size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Type an order number, a customer name or phone, a product SKU, or a fabric code — results appear as you type.
        </p>
      </div>

      <div className="relative mt-8 max-w-2xl">
        <Search size={17} className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-gold-500" />
        <input
          ref={inputRef}
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className="input h-12 pl-11 text-base"
          placeholder="ASO-2601-…, customer phone, product SKU, fabric code…"
        />
      </div>

      {searched && total === 0 && (
        <p className="mt-8 text-sm text-white/45">Nothing found for “{q}”. Try a phone number, order number or name.</p>
      )}

      {total > 0 && (
        <div className="mt-8 grid gap-6 lg:grid-cols-2">
          {results.orders.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><ShoppingCart size={16} className="text-gold-400" /> Orders</h2>
              <div className="mt-3 divide-y divide-white/5">
                {results.orders.map((o) => (
                  <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between gap-3 py-2.5 transition hover:text-gold-300">
                    <span><span className="font-mono text-xs font-bold text-gold-300">{o.orderNo}</span> <span className="text-xs text-white/50">· {o.customer.name} ({o.customer.phone})</span></span>
                    <span className="text-sm font-semibold text-ivory/85">{formatNaira(o.total)}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {results.customers.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Users size={16} className="text-gold-400" /> Customers</h2>
              <div className="mt-3 divide-y divide-white/5">
                {results.customers.map((c) => (
                  <Link key={c.id} href={`/admin/customers/${c.id}`} className="flex items-center justify-between gap-3 py-2.5 transition hover:text-gold-300">
                    <span><span className="text-sm font-medium text-ivory/85">{c.name}</span> <span className="text-xs text-white/45">· {c.phone}</span></span>
                    <span className={cx("rounded-full border px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider", "border-gold-500/40 bg-gold-500/10 text-gold-300")}>{c.loyaltyTier}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}
          {results.products.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Package2 size={16} className="text-gold-400" /> Products</h2>
              <div className="mt-3 divide-y divide-white/5">
                {results.products.map((p) => (
                  <div key={p.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span><span className="text-sm font-medium text-ivory/85">{p.name}</span> <span className="text-xs text-white/40">· {p.sku}</span></span>
                    <span className="text-sm text-gold-300">{formatNaira(p.price)} <span className={cx("ml-1 text-[10px]", p.stock === 0 ? "text-royal-400" : "text-white/40")}>{p.stock} in stock</span></span>
                  </div>
                ))}
              </div>
            </div>
          )}
          {results.fabrics.length > 0 && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Layers size={16} className="text-gold-400" /> Fabrics</h2>
              <div className="mt-3 divide-y divide-white/5">
                {results.fabrics.map((f) => (
                  <div key={f.id} className="flex items-center justify-between gap-3 py-2.5">
                    <span><span className="text-sm font-medium text-ivory/85">{f.name}</span> <span className="text-xs text-white/40">· {f.code}</span></span>
                    <span className="text-sm text-white/60">{f.quantity} yd</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
