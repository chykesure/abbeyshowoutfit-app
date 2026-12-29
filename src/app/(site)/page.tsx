import Link from "next/link";
import { db } from "@/lib/db";
import { formatNaira, CATEGORY_LABELS } from "@/lib/utils";
import { SectionHeading, ProductThumb, StatCard } from "@/components/ui";
import { ArrowRight, Crown, Scissors, Ruler, Truck, ShieldCheck, Sparkles, GraduationCap, Star } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const [featured, testimonials, events, posts, productCount] = await Promise.all([
    db.product.findMany({ where: { featured: true, active: true }, take: 8, orderBy: { createdAt: "asc" } }),
    db.testimonial.findMany({ where: { approved: true }, take: 3, orderBy: { createdAt: "desc" } }),
    db.academyEvent.findMany({ where: { active: true }, take: 3, orderBy: { startDate: "asc" } }),
    db.blogPost.findMany({ where: { published: true }, take: 3, orderBy: { publishedAt: "desc" } }),
    db.product.count({ where: { active: true } }),
  ]);

  return (
    <div className="bg-ink-900">
      {/* ================= HERO ================= */}
      <section className="relative">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/shirt-gold-feather.jpg" alt="Abbeyshowoutfit signature gold feather print shirt" className="h-full w-full object-cover object-top" />
          <div className="hero-overlay absolute inset-0" />
          <div className="twinkle-layer absolute inset-0" aria-hidden="true" />
        </div>
        <div className="container-lux relative flex min-h-[86vh] flex-col items-center justify-center py-24 text-center">
          <p className="animate-fadeUp font-serif text-sm italic tracking-wide text-gold-300 sm:text-base">&ldquo;God Is The Great Designer&rdquo;</p>
          <h1 className="animate-fadeUp mt-5 max-w-4xl font-serif text-5xl font-black leading-[1.05] text-ivory sm:text-6xl lg:text-7xl">
            Bespoke Fashion.<br />
            <span className="gold-text">Royal Craftsmanship.</span>
          </h1>
          <p className="animate-fadeUp mt-6 max-w-2xl text-base leading-relaxed text-white/65 sm:text-lg">
            The house of Abbeyshow Outfit, ready-to-wear &amp; bespoke fashion since 2011, fusing African and Western style. Signature print shirts, senator suits, hand-embroidered agbada. Every stitch is tracked from consultation to doorstep.
          </p>
          <div className="animate-fadeUp mt-9 flex flex-wrap items-center justify-center gap-4">
            <Link href="/shop" className="btn-gold px-7 py-3.5 text-base">
              Shop The Collection <ArrowRight size={17} />
            </Link>
            <Link href="/custom-order" className="btn-ghost px-7 py-3.5 text-base">
              Order A Custom Piece
            </Link>
          </div>
          <div className="animate-fadeUp mt-16 grid w-full max-w-3xl grid-cols-2 gap-4 sm:grid-cols-4">
            {[["2", "Flagship Branches"], ["2,400+", "Clients Dressed"], ["400+", "Tailors Trained"], ["21", "Day Bespoke Cycle"]].map(([v, l]) => (
              <div key={l} className="rounded-xl border border-gold-500/20 bg-ink-950/70 px-4 py-5 backdrop-blur">
                <p className="font-serif text-2xl font-bold text-gold-400">{v}</p>
                <p className="mt-1 text-[11px] uppercase tracking-wider text-white/55">{l}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CATEGORY STRIP ================= */}
      <section className="border-y border-white/10 bg-ink-950 py-4">
        <div className="container-lux flex flex-wrap items-center justify-center gap-x-8 gap-y-2 text-[11px] font-semibold uppercase tracking-[0.25em] text-white/45">
          {["Signature Shirts", "Senator Wear", "Agbada", "Bridal Gowns", "Aso-Ebi", "Kaftans", "Suits", "Kids Collection", "Accessories"].map((c) => (
            <span key={c} className="transition hover:text-gold-400">{c}</span>
          ))}
        </div>
      </section>

      {/* ================= COLLECTIONS ================= */}
      <section className="container-lux py-20">
        <SectionHeading kicker="The Collections" title="Curated For Every Royal Occasion" sub="Three signature worlds, commanding native luxury, ceremonial grandeur, and contemporary ready-to-wear with a fusion edge." />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { img: "/img/senator-white-cap.jpg", title: "Senator & Traditional", desc: "Precision-cut two-piece sets, kaftans and native wear with contemporary edge.", href: "/shop?category=SENATOR" },
            { img: "/img/agbada-royal.jpg", title: "Agbada & Ceremonial", desc: "Grand boubous and hand-guided embroidery for the big occasions.", href: "/shop?category=AGBADA" },
            { img: "/img/shirt-green-tropical.jpg", title: "Signature Print Shirts", desc: "The Abbeyshow ready-to-wear line, bold prints, finest fabrics, perfect fit.", href: "/shop?category=SHIRT" },
          ].map((c) => (
            <Link key={c.title} href={c.href} className="group relative overflow-hidden rounded-2xl border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.img} alt={c.title} className="h-96 w-full object-cover object-top transition duration-700 group-hover:scale-105" />
              <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/30 to-transparent" />
              <div className="absolute bottom-0 left-0 right-0 p-6">
                <h3 className="font-serif text-2xl font-bold text-ivory">{c.title}</h3>
                <p className="mt-1.5 text-sm text-white/60">{c.desc}</p>
                <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-400">
                  Explore <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                </p>
              </div>
            </Link>
          ))}
        </div>
      </section>

      {/* ================= FEATURED PRODUCTS ================= */}
      <section className="border-y border-white/10 bg-ink-950/60 py-20 pattern-bg">
        <div className="container-lux">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading kicker="Ready To Wear" title="Signature Pieces, Ready Now" sub="Hand-finished stock pieces, delivered nationwide within 48 hours." />
            <Link href="/shop" className="btn-ghost btn-sm">View All {productCount} Pieces <ArrowRight size={13} /></Link>
          </div>
          <div className="mt-10 grid grid-cols-2 gap-5 lg:grid-cols-4">
            {featured.slice(0, 8).map((p) => (
              <Link key={p.id} href={`/shop/${p.id}`} className="card-hover group overflow-hidden">
                <div className="relative">
                  <ProductThumb category={p.category} name={p.name} image={p.image} className="h-56 w-full" />
                  <span className="absolute left-3 top-3 badge bg-royal-500/90 text-white">Royal Pick</span>
                </div>
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-500">{CATEGORY_LABELS[p.category]}</p>
                  <h3 className="mt-1 line-clamp-2 text-sm font-medium leading-snug text-ivory group-hover:text-gold-300">{p.name}</h3>
                  <p className="mt-2 font-serif text-lg font-bold text-gold-400">{formatNaira(p.price)}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ================= CUSTOM ORDER JOURNEY ================= */}
      <section className="container-lux py-20">
        <div className="grid items-center gap-12 lg:grid-cols-2">
          <div className="relative overflow-hidden rounded-2xl border border-white/10">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/fold-royal-check.jpg" alt="Finished Abbeyshowoutfit piece with brand hang tag" className="h-[420px] w-full object-cover" />
            <div className="absolute bottom-4 left-4 rounded-xl border border-gold-500/40 bg-ink-950/85 px-5 py-4 backdrop-blur">
              <p className="font-serif text-lg font-bold text-gold-400">21-Day Bespoke Cycle</p>
              <p className="text-xs text-white/55">Measurement → Cutting → Stitching → QC → Delivery</p>
            </div>
          </div>
          <div>
            <SectionHeading kicker="Bespoke Service" title="Your measurements. Your fabric. Your story." sub="Order a fully custom piece online, submit measurements, occasion and references. Our master tailors take it from there, and you watch every stage live from your dashboard." />
            <div className="mt-8 space-y-5">
              {[
                { icon: Ruler, t: "Share your measurements", d: "Use our guided measurement form, or book a fitting at any branch." },
                { icon: Scissors, t: "We cut & craft", d: "Fabric rested, pattern drafted from your block, then hand-embroidered." },
                { icon: Sparkles, t: "Quality check & fitting", d: "Every piece passes the mirror test before it meets you." },
                { icon: Truck, t: "Delivered to your door", d: "Nationwide delivery, or collect at the branch of your choice." },
              ].map((s, i) => (
                <div key={i} className="flex gap-4">
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <s.icon size={19} />
                  </div>
                  <div>
                    <h4 className="font-semibold text-ivory"><span className="mr-2 font-serif text-gold-500">0{i + 1}.</span>{s.t}</h4>
                    <p className="mt-0.5 text-sm leading-relaxed text-white/55">{s.d}</p>
                  </div>
                </div>
              ))}
            </div>
            <Link href="/custom-order" className="btn-gold mt-8 px-6">Start A Custom Order <ArrowRight size={15} /></Link>
          </div>
        </div>
      </section>

      {/* ================= WHY US ================= */}
      <section className="border-y border-white/10 bg-ink-950 py-16">
        <div className="container-lux grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {[
            { icon: Crown, t: "Royal Standard", d: "Hand-guided embroidery and finishing validated by a 3-point QC ritual." },
            { icon: ShieldCheck, t: "Verified Fabrics", d: "Batch-tested lace, brocade and aso-oke, originals only, always." },
            { icon: Ruler, t: "Measurement Archive", d: "Your body block stored securely; refits take minutes, not meetings." },
            { icon: GraduationCap, t: "We Train Tailors", d: "400+ artisans trained at our academy, craft is our legacy." },
          ].map((f) => (
            <div key={f.t} className="card p-6">
              <f.icon size={22} className="text-gold-400" />
              <h3 className="mt-4 font-serif text-lg font-bold text-ivory">{f.t}</h3>
              <p className="mt-2 text-sm leading-relaxed text-white/55">{f.d}</p>
            </div>
          ))}
        </div>
      </section>

      {/* ================= TESTIMONIALS ================= */}
      <section className="container-lux py-20">
        <SectionHeading center kicker="Client Words" title="Dressed, Delighted, Devoted" />
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {testimonials.map((t) => (
            <div key={t.id} className="card flex flex-col p-6">
              <div className="flex gap-1 text-gold-400">
                {Array.from({ length: t.rating }).map((_, i) => <Star key={i} size={15} fill="currentColor" />)}
              </div>
              <p className="mt-4 flex-1 font-serif text-[15px] italic leading-relaxed text-white/75">&ldquo;{t.content}&rdquo;</p>
              <div className="mt-5 border-t border-white/10 pt-4">
                <p className="text-sm font-semibold text-ivory">{t.name}</p>
                <p className="text-xs text-white/45">{t.role}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* ================= ACADEMY TEASER ================= */}
      <section className="container-lux pb-20">
        <div className="grid gap-8 lg:grid-cols-5">
          <div className="relative overflow-hidden rounded-2xl border border-white/10 lg:col-span-2">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/img/fold-grey-tartan.jpg" alt="Abbeyshowoutfit Fashion Academy" className="h-full min-h-[320px] w-full object-cover" />
            <div className="absolute inset-0 bg-gradient-to-t from-ink-950/90 to-transparent" />
            <div className="absolute bottom-0 p-6">
              <p className="kicker">Abbeyshow Academy</p>
              <h3 className="mt-2 font-serif text-2xl font-bold text-ivory">Learn The Craft Behind The Crown</h3>
            </div>
          </div>
          <div className="lg:col-span-3">
            <SectionHeading kicker="Seminars & Courses" title="Upcoming At The Academy" sub="Workshops, virtual masterclasses and our flagship 12-week pattern drafting course." />
            <div className="mt-6 space-y-4">
              {events.map((e) => (
                <div key={e.id} className="card flex flex-wrap items-center justify-between gap-4 p-5">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-wider text-gold-500">{e.type} · {e.mode}</p>
                    <h4 className="mt-1 font-semibold text-ivory">{e.title}</h4>
                    <p className="mt-1 text-xs text-white/50">{new Date(e.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })} · {e.facilitator}</p>
                  </div>
                  <div className="text-right">
                    <p className="font-serif text-lg font-bold text-gold-400">{e.fee === 0 ? "Free" : formatNaira(e.fee)}</p>
                    <Link href="/academy" className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-gold-400 hover:text-gold-300">Register <ArrowRight size={12} /></Link>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* ================= JOURNAL TEASER ================= */}
      <section className="border-t border-white/10 bg-ink-950/60 py-20">
        <div className="container-lux">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <SectionHeading kicker="The Journal" title="Style Intelligence" />
            <Link href="/blog" className="btn-ghost btn-sm">All Articles <ArrowRight size={13} /></Link>
          </div>
          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {posts.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="card-hover group flex flex-col overflow-hidden">
                {p.coverImage && (
                  <div className="relative h-44 w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={p.coverImage} alt={p.title} className="h-full w-full object-cover object-top transition duration-700 group-hover:scale-105" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gold-500">{p.category.replace("_", " ")}</p>
                  <h3 className="mt-2 flex-1 font-serif text-lg font-bold leading-snug text-ivory group-hover:text-gold-300">{p.title}</h3>
                  <p className="mt-3 line-clamp-2 text-sm text-white/55">{p.excerpt}</p>
                  <p className="mt-4 text-xs text-white/40">{new Date(p.publishedAt!).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" })} · {p.author}</p>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* ================= FINAL CTA ================= */}
      <section className="relative overflow-hidden border-t border-white/10">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/shirt-black-pinstripe.jpg" alt="" className="h-full w-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-ink-950/70" />
        </div>
        <div className="container-lux relative py-20 text-center">
          <Crown size={34} className="mx-auto text-gold-400" />
          <h2 className="mt-4 font-serif text-4xl font-black text-ivory sm:text-5xl">Your Next Statement Piece <span className="gold-text">Starts Here</span></h2>
          <p className="mx-auto mt-4 max-w-xl text-white/60">Shop ready-to-wear or commission a bespoke masterpiece. Track it from our cutting table to your wardrobe.</p>
          <div className="mt-8 flex flex-wrap justify-center gap-4">
            <Link href="/shop" className="btn-gold px-7 py-3.5">Shop Now</Link>
            <Link href="/custom-order" className="btn-ghost px-7 py-3.5">Commission Bespoke</Link>
          </div>
        </div>
      </section>
    </div>
  );
}
