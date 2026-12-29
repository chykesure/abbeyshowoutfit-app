"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCart } from "@/components/CartContext";
import { formatNaira, CATEGORY_LABELS, formatDate, cx, COMPANY } from "@/lib/utils";
import { ProductThumb } from "@/components/ui";
import {
  ShoppingBag, Check, Crown, Ruler, Truck, ShieldCheck, Heart, X, Star,
  MessageCircle, BadgeCheck, ZoomIn, Globe, Send, PenLine,
} from "lucide-react";

type Product = {
  id: string; name: string; sku: string; category: string; description: string | null;
  price: number; comparePrice: number | null; sizes: string; colors: string; fabric: string | null; stock: number;
  image?: string | null; images?: string | null;
};

type ReviewRow = {
  id: string; name: string; rating: number; title: string | null; content: string;
  photo: string | null; verifiedBuyer: boolean; createdAt: string | Date;
};

type Fx = { USD: number; GBP: number; EUR: number };

const SIZE_GUIDE: Record<string, Array<{ field: string; male: string; female: string }>> = {
  DEFAULT: [
    { field: "Neck", male: "14 – 17 in", female: "12.5 – 15 in" },
    { field: "Shoulder", male: "17 – 20 in", female: "14 – 17 in" },
    { field: "Chest / Bust", male: "36 – 46 in", female: "32 – 42 in" },
    { field: "Sleeve length", male: "23 – 26 in", female: "21 – 24 in" },
    { field: "Shirt / gown length", male: "28 – 34 in", female: "38 – 52 in" },
    { field: "Waist (trousers)", male: "30 – 40 in", female: "26 – 36 in" },
    { field: "Trouser length", male: "40 – 44 in", female: "39 – 43 in" },
  ],
};

export default function ProductDetailClient({
  product, related, reviews, avgRating, wishlisted, fx, loggedIn,
}: {
  product: Product;
  related: Product[];
  reviews: ReviewRow[];
  avgRating: number | null;
  wishlisted: boolean;
  fx: Fx;
  loggedIn: boolean;
}) {
  const { add } = useCart();
  const router = useRouter();
  const [size, setSize] = useState<string>(product.sizes.split(",")[0] ?? "M");
  const [color, setColor] = useState<string>(product.colors.split(",")[0]?.trim() ?? "");
  const [added, setAdded] = useState(false);
  const [activeImg, setActiveImg] = useState(0);
  const [lightbox, setLightbox] = useState(false);
  const [zoomPos, setZoomPos] = useState<{ x: number; y: number } | null>(null);
  const [wish, setWish] = useState(wishlisted);
  const [wishMsg, setWishMsg] = useState<string | null>(null);
  const [guideOpen, setGuideOpen] = useState(false);

  // reviews state
  const [showForm, setShowForm] = useState(false);
  const [rvName, setRvName] = useState("");
  const [rvRating, setRvRating] = useState(5);
  const [rvTitle, setRvTitle] = useState("");
  const [rvContent, setRvContent] = useState("");
  const [rvPhoto, setRvPhoto] = useState("");
  const [rvMsg, setRvMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [rvBusy, setRvBusy] = useState(false);

  const gallery = useMemo(() => {
    const extra = (product.images ?? "").split(",").map((s) => s.trim()).filter(Boolean);
    const all = [product.image, ...extra].filter(Boolean) as string[];
    return all.length > 0 ? all : [];
  }, [product.image, product.images]);

  const sizes = product.sizes.split(",").map((s) => s.trim()).filter(Boolean);
  const colors = product.colors.split(",").map((c) => c.trim()).filter(Boolean);
  const guide = SIZE_GUIDE[product.category] ?? SIZE_GUIDE.DEFAULT;

  useEffect(() => {
    if (!wishMsg) return;
    const t = setTimeout(() => setWishMsg(null), 3500);
    return () => clearTimeout(t);
  }, [wishMsg]);

  const handleAdd = () => {
    if (product.stock === 0) return;
    add({ productId: product.id, name: product.name, price: product.price, qty: 1, size, color });
    setAdded(true);
    setTimeout(() => setAdded(false), 2500);
  };

  const toggleWish = async () => {
    try {
      const res = await fetch("/api/wishlist", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ productId: product.id }) });
      if (res.status === 401 || res.status === 403) {
        setWishMsg("Login as a customer to save favourites.");
        return;
      }
      const data = await res.json();
      setWish(!!data.wishlisted);
      setWishMsg(data.wishlisted ? "Saved to your wishlist." : "Removed from your wishlist.");
    } catch {
      setWishMsg("Could not update the wishlist, try again.");
    }
  };

  const submitReview = async () => {
    setRvBusy(true);
    setRvMsg(null);
    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: product.id, name: rvName || "Anonymous", rating: rvRating, title: rvTitle, content: rvContent, photo: rvPhoto || null }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not submit review");
      setRvMsg({ ok: true, text: data.message });
      setRvTitle("");
      setRvContent("");
      setRvPhoto("");
      setTimeout(() => setShowForm(false), 2500);
      router.refresh();
    } catch (e) {
      setRvMsg({ ok: false, text: e instanceof Error ? e.message : "Could not submit review" });
    } finally {
      setRvBusy(false);
    }
  };

  const uploadReviewPhoto = async (file: File) => {
    const fd = new FormData();
    fd.append("file", file);
    try {
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.url) setRvPhoto(data.url);
    } catch {
      /* photo optional — ignore */
    }
  };

  const usd = product.price / fx.USD;
  const gbp = product.price / fx.GBP;

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-10">
        <nav className="mb-8 flex items-center gap-2 text-xs text-white/45">
          <Link href="/" className="hover:text-gold-400">Home</Link> /
          <Link href="/shop" className="hover:text-gold-400">Shop</Link> /
          <Link href={`/shop?category=${product.category}`} className="hover:text-gold-400">{CATEGORY_LABELS[product.category]}</Link> /
          <span className="text-ivory/80">{product.name}</span>
        </nav>

        <div className="grid gap-10 lg:grid-cols-2">
          {/* ============ GALLERY ============ */}
          <div>
            <div
              className="relative overflow-hidden rounded-2xl border border-white/10"
              onMouseEnter={() => gallery[activeImg] && setZoomPos({ x: 50, y: 50 })}
              onMouseLeave={() => setZoomPos(null)}
              onMouseMove={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setZoomPos({ x: ((e.clientX - r.left) / r.width) * 100, y: ((e.clientY - r.top) / r.height) * 100 });
              }}
            >
              {gallery.length > 0 ? (
                <img
                  src={gallery[activeImg]}
                  alt={product.name}
                  className="h-[480px] w-full cursor-zoom-in object-cover object-top transition-transform duration-200"
                  style={zoomPos ? { transform: "scale(1.6)", transformOrigin: `${zoomPos.x}% ${zoomPos.y}%` } : undefined}
                  onClick={() => setLightbox(true)}
                />
              ) : (
                <ProductThumb category={product.category} name={product.name} className="h-[480px] w-full" />
              )}
              {gallery.length > 0 && (
                <button onClick={() => setLightbox(true)} className="absolute bottom-3 right-3 flex items-center gap-1.5 rounded-lg bg-ink-950/80 px-3 py-1.5 text-xs text-gold-300 backdrop-blur transition hover:bg-ink-950">
                  <ZoomIn size={14} /> Zoom
                </button>
              )}
              <button
                onClick={toggleWish}
                aria-label="Toggle wishlist"
                className={cx("absolute right-3 top-3 rounded-full border p-2.5 backdrop-blur transition", wish ? "border-royal-400 bg-royal-500/20 text-royal-400" : "border-white/15 bg-ink-950/70 text-white/60 hover:text-royal-400")}
              >
                <Heart size={17} fill={wish ? "currentColor" : "none"} />
              </button>
            </div>
            {wishMsg && <p className="mt-2 text-xs text-gold-300">{wishMsg}</p>}
            {gallery.length > 1 && (
              <div className="mt-3 flex gap-2.5">
                {gallery.map((img, i) => (
                  <button
                    key={img + i}
                    onClick={() => setActiveImg(i)}
                    className={cx("h-20 w-20 overflow-hidden rounded-lg border-2 transition", i === activeImg ? "border-gold-500" : "border-white/10 opacity-60 hover:opacity-100")}
                  >
                    <img src={img} alt={`${product.name} view ${i + 1}`} className="h-full w-full object-cover object-top" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* ============ DETAILS ============ */}
          <div>
            <p className="text-[11px] font-semibold uppercase tracking-[0.25em] text-gold-500">{CATEGORY_LABELS[product.category]} · {product.sku}</p>
            <h1 className="mt-3 font-serif text-3xl font-black leading-tight text-ivory sm:text-4xl">{product.name}</h1>
            {reviews.length > 0 && avgRating !== null && (
              <div className="mt-3 flex items-center gap-2">
                <div className="flex text-gold-400">
                  {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={14} fill={s <= Math.round(avgRating) ? "currentColor" : "none"} />)}
                </div>
                <span className="text-xs text-white/50">{avgRating.toFixed(1)} · {reviews.length} review{reviews.length === 1 ? "" : "s"}</span>
              </div>
            )}
            <div className="mt-4 flex items-baseline gap-3">
              <span className="font-serif text-3xl font-bold text-gold-400">{formatNaira(product.price)}</span>
              {product.comparePrice && product.comparePrice > product.price && (
                <span className="text-lg text-white/35 line-through">{formatNaira(product.comparePrice)}</span>
              )}
            </div>
            {product.category !== "ACCESSORIES" && (
              <p className="mt-2 flex items-center gap-2 text-xs text-white/45">
                <Globe size={13} className="text-gold-500" />
                International clients: approx ${usd.toFixed(0)} · £{gbp.toFixed(0)} — pay by transfer, WhatsApp us for shipping.
              </p>
            )}
            <p className="mt-5 leading-relaxed text-white/60">{product.description}</p>
            {product.fabric && <p className="mt-3 text-sm text-white/50"><span className="font-semibold text-gold-400">Fabric:</span> {product.fabric}</p>}

            {/* size selector + size guide */}
            <div className="mt-7">
              <div className="flex items-center justify-between">
                <p className="label">Size</p>
                <button onClick={() => setGuideOpen(true)} className="flex items-center gap-1 text-xs text-gold-400 underline-offset-2 hover:underline">
                  <Ruler size={13} /> Size guide
                </button>
              </div>
              <div className="mt-2 flex flex-wrap gap-2">
                {sizes.map((s) => (
                  <button key={s} onClick={() => setSize(s)}
                    className={cx("min-w-12 rounded-lg border px-3.5 py-2 text-sm font-medium transition", size === s ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/60 hover:border-gold-500/40")}>
                    {s}
                  </button>
                ))}
              </div>
              {!loggedIn && (
                <p className="mt-2 text-[11px] text-white/40">
                  Custom fit? <Link href="/account/measurements" className="text-gold-400 underline">Save your measurements</Link> and we tailor to your exact body.
                </p>
              )}
            </div>

            {/* color selector */}
            {colors.length > 0 && (
              <div className="mt-5">
                <p className="label">Colour</p>
                <div className="flex flex-wrap gap-2">
                  {colors.map((c) => (
                    <button key={c} onClick={() => setColor(c)}
                      className={cx("rounded-lg border px-3.5 py-2 text-sm font-medium transition", color === c ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/60 hover:border-gold-500/40")}>
                      {c}
                    </button>
                  ))}
                </div>
              </div>
            )}

            <div className="mt-7 flex flex-wrap gap-3">
              <button onClick={handleAdd} disabled={product.stock === 0} className="btn-gold flex-1 py-3.5 sm:flex-none sm:px-8">
                {added ? <><Check size={17} /> Added To Cart</> : <><ShoppingBag size={17} /> {product.stock === 0 ? "Sold Out" : "Add To Cart"}</>}
              </button>
              <Link href="/cart" className="btn-ghost py-3.5 px-6">View Cart</Link>
              <a
                href={`https://wa.me/${COMPANY.socials.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent(`Hello Abbeyshowoutfit, I want to order "${product.name}" (${product.sku}, size ${size}). Please advise on availability and delivery.`)}`}
                target="_blank" rel="noreferrer"
                className="btn-ghost flex items-center gap-2 py-3.5 px-5 text-emerald-300"
              >
                <MessageCircle size={16} /> Order on WhatsApp
              </a>
            </div>
            {product.stock > 0 && product.stock <= 3 && (
              <p className="mt-3 text-xs font-medium text-gold-300">Only {product.stock} left in store — sell-out risk high.</p>
            )}

            <div className="card mt-8 grid grid-cols-2 gap-4 p-5 text-sm">
              {[
                { icon: Crown, t: "Bank transfer checkout", d: "Zenith Bank · 1213661569" },
                { icon: Truck, t: "48-hour nationwide delivery", d: "Free above ₦150,000" },
                { icon: ShieldCheck, t: "3-day exchange window", d: "Unworn, tags intact" },
                { icon: Ruler, t: "Need a custom fit?", d: "Commission this piece bespoke" },
              ].map((f, i) => (
                <div key={i} className="flex gap-2.5">
                  <f.icon size={16} className="mt-0.5 shrink-0 text-gold-400" />
                  <div><p className="font-medium text-ivory/85">{f.t}</p><p className="text-xs text-white/45">{f.d}</p></div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* ============ REVIEWS ============ */}
        <div className="mt-20 border-t border-white/10 pt-12">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <p className="kicker">Client Voices</p>
              <h2 className="mt-2 font-serif text-2xl font-bold text-ivory sm:text-3xl">Reviews for this piece</h2>
            </div>
            <button onClick={() => setShowForm((v) => !v)} className="btn-ghost flex items-center gap-2 px-5 py-2.5 text-sm">
              <PenLine size={15} /> {showForm ? "Close" : "Write a review"}
            </button>
          </div>

          {showForm && (
            <div className="card mt-6 p-6">
              {rvMsg && (
                <p className={cx("mb-4 rounded-lg border px-3 py-2 text-xs", rvMsg.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-royal-500/40 bg-royal-500/10 text-royal-400")}>
                  {rvMsg.text}
                </p>
              )}
              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="label">Your name *</label>
                  <input className="input" value={rvName} onChange={(e) => setRvName(e.target.value)} placeholder={loggedIn ? "Your account name" : "e.g. Adebayo O."} />
                </div>
                <div>
                  <label className="label">Your rating *</label>
                  <div className="mt-1 flex gap-1">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <button key={s} onClick={() => setRvRating(s)} aria-label={`${s} star`} className="text-gold-400 transition hover:scale-110">
                        <Star size={22} fill={s <= rvRating ? "currentColor" : "none"} />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
              <div className="mt-4">
                <label className="label">Headline</label>
                <input className="input" value={rvTitle} onChange={(e) => setRvTitle(e.target.value)} placeholder="e.g. Perfect agbada for my wedding" />
              </div>
              <div className="mt-4">
                <label className="label">Your review *</label>
                <textarea className="input min-h-24" value={rvContent} onChange={(e) => setRvContent(e.target.value)} placeholder="Fit, fabric quality, delivery — tell other clients everything." />
              </div>
              <div className="mt-4 flex flex-wrap items-center gap-4">
                <label className="btn-ghost flex cursor-pointer items-center gap-2 px-4 py-2 text-xs">
                  <Send size={13} /> {rvPhoto ? "Photo attached" : "Attach a photo (optional)"}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => e.target.files?.[0] && uploadReviewPhoto(e.target.files[0])} />
                </label>
                <button onClick={submitReview} disabled={rvBusy || !rvContent} className="btn-gold px-6 py-2.5 text-sm disabled:opacity-50">
                  {rvBusy ? "Submitting..." : "Submit review"}
                </button>
                <span className="text-[11px] text-white/40">Reviews are moderated by the house before appearing.</span>
              </div>
            </div>
          )}

          {reviews.length === 0 ? (
            <p className="mt-8 text-sm text-white/45">No reviews yet — be the first to rate this piece.</p>
          ) : (
            <div className="mt-8 grid gap-5 md:grid-cols-2">
              {reviews.map((r) => (
                <div key={r.id} className="card p-5">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex text-gold-400">
                      {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={13} fill={s <= r.rating ? "currentColor" : "none"} />)}
                    </div>
                    {r.verifiedBuyer && (
                      <span className="flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                        <BadgeCheck size={11} /> Verified buyer
                      </span>
                    )}
                  </div>
                  {r.title && <p className="mt-2.5 font-serif font-bold text-ivory">{r.title}</p>}
                  <p className="mt-1.5 text-sm leading-relaxed text-white/60">{r.content}</p>
                  {r.photo && (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={r.photo} alt={`Customer photo, ${r.name}`} className="mt-3 h-40 w-40 rounded-lg border border-white/10 object-cover" />
                  )}
                  <p className="mt-3 text-[11px] text-white/40">{r.name} · {formatDate(r.createdAt)}</p>
                </div>
              ))}
            </div>
          )}
        </div>

        {related.length > 0 && (
          <div className="mt-20">
            <h2 className="font-serif text-2xl font-bold text-ivory">You May Also Admire</h2>
            <div className="mt-6 grid grid-cols-2 gap-5 md:grid-cols-4">
              {related.map((r) => (
                <Link key={r.id} href={`/shop/${r.id}`} className="card-hover group overflow-hidden">
                  <ProductThumb category={r.category} name={r.name} image={r.image} className="h-48 w-full" />
                  <div className="p-4">
                    <h3 className="line-clamp-1 text-sm font-medium text-ivory group-hover:text-gold-300">{r.name}</h3>
                    <p className="mt-1.5 font-serif font-bold text-gold-400">{formatNaira(r.price)}</p>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* ============ LIGHTBOX ============ */}
      {lightbox && gallery.length > 0 && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/90 p-4" onClick={() => setLightbox(false)}>
          <button className="absolute right-5 top-5 rounded-full border border-white/20 p-2.5 text-white/70 hover:text-white" aria-label="Close">
            <X size={18} />
          </button>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={gallery[activeImg]} alt={product.name} className="max-h-[88vh] max-w-full rounded-xl object-contain" onClick={(e) => e.stopPropagation()} />
          {gallery.length > 1 && (
            <div className="absolute bottom-6 flex gap-2" onClick={(e) => e.stopPropagation()}>
              {gallery.map((img, i) => (
                <button key={img + i} onClick={() => setActiveImg(i)} className={cx("h-2.5 w-2.5 rounded-full transition", i === activeImg ? "bg-gold-400" : "bg-white/30")} aria-label={`Image ${i + 1}`} />
              ))}
            </div>
          )}
        </div>
      )}

      {/* ============ SIZE GUIDE MODAL ============ */}
      {guideOpen && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-black/70 p-4" onClick={() => setGuideOpen(false)}>
          <div className="card w-full max-w-lg p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between">
              <h3 className="font-serif text-xl font-bold text-ivory">Size guide <span className="text-gold-400">· inches</span></h3>
              <button onClick={() => setGuideOpen(false)} className="text-white/50 hover:text-white" aria-label="Close"><X size={17} /></button>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-white/50">
              Measure over light clothing with a tape; keep one finger between tape and body. When you sit between two sizes, take the bigger — or send us your exact measurements and we tailor bespoke.
            </p>
            <div className="-mx-1 overflow-x-auto"><table className="mt-4 w-full min-w-[420px] text-sm">
              <thead>
                <tr className="border-b border-white/10 text-left text-[11px] uppercase tracking-wider text-white/45">
                  <th className="pb-2">Measurement</th><th className="pb-2">Men</th><th className="pb-2">Women</th>
                </tr>
              </thead>
              <tbody>
                {guide.map((g) => (
                  <tr key={g.field} className="border-b border-white/5">
                    <td className="py-2 text-ivory/85">{g.field}</td>
                    <td className="py-2 text-white/60">{g.male}</td>
                    <td className="py-2 text-white/60">{g.female}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <a
              href={`https://wa.me/${COMPANY.socials.whatsapp.replace(/\D/g, "")}?text=${encodeURIComponent("Hello Abbeyshowoutfit, please help me pick the right size. My measurements: ")}`}
              target="_blank" rel="noreferrer"
              className="mt-5 flex items-center justify-center gap-2 rounded-lg border border-emerald-500/40 bg-emerald-500/10 py-2.5 text-sm font-medium text-emerald-300 transition hover:bg-emerald-500/20"
            >
              <MessageCircle size={15} /> Not sure? Send your measurements on WhatsApp
            </a>
          </div>
        </div>
      )}
    </div>
  );
}
