"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartContext";
import { formatNaira } from "@/lib/utils";
import { ProductThumb, EmptyState } from "@/components/ui";
import BankDetails from "@/components/BankDetails";
import { Trash2, Minus, Plus, ArrowRight, Landmark, ShieldCheck, Tag, Sparkles } from "lucide-react";

export default function CartPage() {
  const { items, remove, setQty, total, clear } = useCart();
  const router = useRouter();
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [me, setMe] = useState<{ name: string; email: string; phone: string; role?: string; loyaltyPoints?: number } | null>(null);
  const [form, setForm] = useState({ name: "", email: "", phone: "", address: "", city: "", branch: "" });
  // discount code + loyalty redemption
  const [coupon, setCoupon] = useState("");
  const [couponInfo, setCouponInfo] = useState<{ code: string; discount: number; message: string } | null>(null);
  const [couponErr, setCouponErr] = useState<string | null>(null);
  const [pointsInput, setPointsInput] = useState("");
  const [pointsApplied, setPointsApplied] = useState(0);
  const [couponBusy, setCouponBusy] = useState(false);

  useEffect(() => {
    fetch("/api/auth/me")
      .then((r) => r.json())
      .then((d) => {
        if (d.user) {
          setMe(d.user);
          setForm((f) => ({ ...f, name: d.user.name ?? "", email: d.user.email ?? "", phone: d.user.phone ?? "" }));
        }
      })
      .catch(() => {});
  }, []);

  const couponDiscount = couponInfo?.discount ?? 0;
  const pointsDiscount = pointsApplied * 10;
  const deliveryFee = total > 150000 || total === 0 ? 0 : 3500;
  const grandTotal = Math.max(0, total - couponDiscount - pointsDiscount) + deliveryFee;

  const applyCoupon = async () => {
    setCouponErr(null);
    setCouponInfo(null);
    if (!coupon.trim()) return;
    setCouponBusy(true);
    try {
      const res = await fetch("/api/coupons/validate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code: coupon.trim(), subtotal: total }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Invalid code");
      setCouponInfo({ code: data.code, discount: data.discount, message: data.message });
    } catch (e) {
      setCouponErr(e instanceof Error ? e.message : "Invalid code");
    } finally {
      setCouponBusy(false);
    }
  };

  const maxPoints = Math.min(me?.loyaltyPoints ?? 0, Math.floor((total - couponDiscount) / 10));
  const applyPoints = () => {
    const requested = Math.max(0, Math.floor(Number(pointsInput) || 0));
    setPointsApplied(Math.min(requested, maxPoints));
  };

  const submit = async () => {
    setError(null);
    if (!form.name || !form.email || !form.phone) {
      setError("Please fill your name, email and phone number.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/orders/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: items.map((i) => ({ productId: i.productId, qty: i.qty, size: i.size, color: i.color })),
          customer: form,
          couponCode: couponInfo?.code ?? undefined,
          pointsToRedeem: pointsApplied || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Checkout failed");
      clear();
      router.push(`/checkout/success?order=${data.orderNo}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Checkout failed");
      setSubmitting(false);
    }
  };

  if (items.length === 0) {
    return (
      <div className="bg-ink-900">
        <div className="container-lux py-20">
          <EmptyState icon={<span className="text-4xl">🛍</span>} title="Your cart is empty" hint="Explore the royal collection and add pieces you love." />
          <div className="mt-8 text-center">
            <Link href="/shop" className="btn-gold px-7 py-3">Shop The Collection</Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-10">
        <h1 className="font-serif text-3xl font-black text-ivory">Your <span className="gold-text">Cart</span></h1>

        <div className="mt-8 grid gap-8 lg:grid-cols-5">
          {/* items */}
          <div className="space-y-4 lg:col-span-3">
            {items.map((i) => (
              <div key={i.productId + (i.size ?? "")} className="card flex flex-wrap items-center gap-4 p-4">
                <ProductThumb category="READY" name={i.name} className="h-20 w-20 shrink-0 rounded-lg" />
                <div className="min-w-40 flex-1">
                  <h3 className="text-sm font-medium leading-snug text-ivory">{i.name}</h3>
                  <p className="mt-1 text-xs text-white/45">{[i.size, i.color].filter(Boolean).join(" · ")}</p>
                  <p className="mt-1 font-serif text-base font-bold text-gold-400">{formatNaira(i.price)}</p>
                </div>
                <div className="flex items-center gap-2">
                  <button onClick={() => setQty(i.productId, i.size, i.qty - 1)} className="rounded-md border border-white/10 bg-ink-800 p-1.5 text-white/60 hover:text-gold-400"><Minus size={13} /></button>
                  <span className="w-8 text-center text-sm font-semibold">{i.qty}</span>
                  <button onClick={() => setQty(i.productId, i.size, i.qty + 1)} className="rounded-md border border-white/10 bg-ink-800 p-1.5 text-white/60 hover:text-gold-400"><Plus size={13} /></button>
                </div>
                <button onClick={() => remove(i.productId, i.size)} className="rounded-md p-2 text-white/40 transition hover:text-royal-400"><Trash2 size={16} /></button>
              </div>
            ))}
            <button onClick={clear} className="text-xs text-white/40 underline hover:text-royal-400">Clear cart</button>
          </div>

          {/* summary + details */}
          <div className="space-y-5 lg:col-span-2">
            <div className="card p-5">
              <h3 className="font-serif text-lg font-bold text-ivory">Order Summary</h3>
              <div className="mt-4 space-y-2.5 text-sm">
                <div className="flex justify-between text-white/60"><span>Subtotal</span><span>{formatNaira(total)}</span></div>
                {couponInfo && (
                  <div className="flex justify-between text-emerald-300"><span>Discount ({couponInfo.code})</span><span>-{formatNaira(couponDiscount)}</span></div>
                )}
                {pointsApplied > 0 && (
                  <div className="flex justify-between text-emerald-300"><span>Loyalty points ({pointsApplied})</span><span>-{formatNaira(pointsDiscount)}</span></div>
                )}
                <div className="flex justify-between text-white/60"><span>Delivery</span><span>{deliveryFee === 0 ? "Free" : formatNaira(deliveryFee)}</span></div>
                <div className="gold-divider my-3" />
                <div className="flex justify-between font-serif text-lg font-bold"><span className="text-ivory">Total</span><span className="text-gold-400">{formatNaira(grandTotal)}</span></div>
              </div>

              {/* discount code */}
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-500"><Tag size={12} /> Discount code</p>
                <div className="mt-2 flex gap-2">
                  <input className="input h-9 py-1" value={coupon} onChange={(e) => setCoupon(e.target.value.toUpperCase())} placeholder="e.g. OWAMBE2026" />
                  <button onClick={applyCoupon} disabled={couponBusy} className="btn-gold shrink-0 px-3 py-1.5 text-xs">{couponBusy ? "..." : "Apply"}</button>
                </div>
                {couponErr && <p className="mt-1.5 text-[11px] text-royal-400">{couponErr}</p>}
                {couponInfo && <p className="mt-1.5 text-[11px] text-emerald-300">{couponInfo.message}</p>}
              </div>

              {/* loyalty points */}
              {(me?.role === "CUSTOMER") && (me?.loyaltyPoints ?? 0) > 0 && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-500"><Sparkles size={12} /> Loyalty — you have {me?.loyaltyPoints} points</p>
                  {pointsApplied > 0 ? (
                    <p className="mt-2 text-[11px] text-emerald-300">{pointsApplied} points applied, worth {formatNaira(pointsDiscount)}. <button onClick={() => setPointsApplied(0)} className="text-white/45 underline">Remove</button></p>
                  ) : (
                    <div className="mt-2 flex gap-2">
                      <input type="number" min={0} max={maxPoints} className="input h-9 py-1" value={pointsInput} onChange={(e) => setPointsInput(e.target.value)} placeholder={`Up to ${maxPoints}`} />
                      <button onClick={applyPoints} className="btn-gold shrink-0 px-3 py-1.5 text-xs">Use points</button>
                    </div>
                  )}
                  <p className="mt-1 text-[10px] text-white/35">1 point = ₦10. Points are earned on every confirmed payment.</p>
                </div>
              )}
            </div>

            <div className="card p-5">
              <h3 className="font-serif text-lg font-bold text-ivory">Delivery Details</h3>
              {!me && (
                <p className="mt-2 text-xs text-white/45">Have an account? <Link href="/login" className="text-gold-400 underline">Login</Link> to track this order from your dashboard. Or continue as guest.</p>
              )}
              <div className="mt-4 space-y-3.5">
                <div><label className="label">Full Name *</label><input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Emeka Obinna" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">Email *</label><input type="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="you@email.com" /></div>
                  <div><label className="label">Phone *</label><input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+234 800 000 0000" /></div>
                </div>
                <div><label className="label">Delivery Address</label><input className="input" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} placeholder="Street, area" /></div>
                <div className="grid grid-cols-2 gap-3">
                  <div><label className="label">City</label><input className="input" value={form.city} onChange={(e) => setForm({ ...form, city: e.target.value })} placeholder="Ilesa" /></div>
                  <div>
                    <label className="label">Preferred Branch</label>
                    <select className="input" value={form.branch} onChange={(e) => setForm({ ...form, branch: e.target.value })}>
                      <option value="">Any branch</option>
                      <option value="SHOWROOM">Show Room, Otapete, Ilesa (HQ)</option>
                      <option value="PROD-OFFICE">Production Office, Oko-Oye, Ilesa</option>
                    </select>
                  </div>
                </div>
              </div>
              {error && <p className="mt-3 rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
              <button onClick={submit} disabled={submitting} className="btn-gold mt-5 w-full py-3.5">
                {submitting ? "Placing Order..." : <>Place Order · Pay By Transfer <ArrowRight size={15} /></>}
              </button>
              <p className="mt-3 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/45">
                <ShieldCheck size={13} className="mt-0.5 shrink-0 text-gold-500" />
                After placing the order you will see the official Abbeyshowoutfit bank account on the confirmation page, together with your tracking number. Send your payment receipt on WhatsApp and we confirm instantly, then production begins.
              </p>
              <div className="mt-4">
                <BankDetails compact />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
