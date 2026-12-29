import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { SectionHeading } from "@/components/ui";
import { Camera } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = {
  title: "Lookbook — Our Work, Occasion by Occasion | Abbeyshowoutfit",
  description: "Real outfits delivered by the Abbeyshowoutfit house — weddings, owambe, coronations, Friday wear. Craftsmanship you can see, occasion by occasion.",
};

const OCCASIONS = [
  { tag: "wedding", label: "Weddings" },
  { tag: "owambe", label: "Owambe" },
  { tag: "coronation", label: "Coronation & Chieftaincy" },
  { tag: "friday", label: "Friday Wear" },
  { tag: "bridal", label: "Bridal" },
  { tag: "diaspora", label: "Diaspora Orders" },
];

export default async function LookbookPage({ searchParams }: { searchParams: Promise<{ occasion?: string }> }) {
  const { occasion } = await searchParams;
  const posts = await db.blogPost.findMany({
    where: { category: "LOOKBOOK", published: true },
    orderBy: { publishedAt: "desc" },
    take: 60,
  });
  const filtered = occasion ? posts.filter((p) => (p.tags ?? "").toLowerCase().includes(occasion)) : posts;

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-16">
        <SectionHeading
          kicker="The Lookbook"
          title="Our Work, Worn By Real Clients"
          sub="Every piece below left our production floor at Oko-Oye and stepped into a real occasion. This is craftsmanship you can judge with your own eyes — filter by the occasion you are dressing for."
        />

        <div className="mt-8 flex flex-wrap items-center justify-center gap-2.5">
          <Link
            href="/lookbook"
            className={!occasion ? "rounded-full border border-gold-500 bg-gold-500/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-300" : "rounded-full border border-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/50 transition hover:border-gold-500/40 hover:text-gold-300"}
          >
            All work
          </Link>
          {OCCASIONS.map((o) => (
            <Link
              key={o.tag}
              href={`/lookbook?occasion=${o.tag}`}
              className={occasion === o.tag ? "rounded-full border border-gold-500 bg-gold-500/15 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-gold-300" : "rounded-full border border-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-wider text-white/50 transition hover:border-gold-500/40 hover:text-gold-300"}
            >
              {o.label}
            </Link>
          ))}
        </div>

        {filtered.length === 0 ? (
          <div className="mt-14 flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-ink-850 px-6 py-16 text-center">
            <Camera size={34} className="text-gold-500/60" />
            <p className="mt-4 font-serif text-lg text-ivory">New looks are being photographed</p>
            <p className="mt-1.5 max-w-sm text-sm text-white/45">
              Our latest deliveries are in the studio. Meanwhile, browse the ready-to-wear collection — every product page carries the true photographs.
            </p>
            <Link href="/shop" className="btn-gold mt-6 px-6 py-2.5 text-sm">Shop The Collection</Link>
          </div>
        ) : (
          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {filtered.map((p) => (
              <Link key={p.id} href={`/blog/${p.slug}`} className="group relative overflow-hidden rounded-2xl border border-white/10">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.coverImage ?? "/img/agbada-royal.jpg"} alt={p.title} className="h-96 w-full object-cover object-top transition duration-700 group-hover:scale-105" />
                <div className="absolute inset-0 bg-gradient-to-t from-ink-950 via-ink-950/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-5">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-400">{(p.tags ?? "House work").split(",")[0]}</p>
                  <h3 className="mt-1.5 font-serif text-xl font-bold leading-snug text-ivory">{p.title}</h3>
                  <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/55">{p.excerpt}</p>
                  <p className="mt-2 text-[10px] uppercase tracking-wider text-white/35">{formatDate(p.publishedAt)}</p>
                </div>
              </Link>
            ))}
          </div>
        )}

        <div className="mt-14 rounded-2xl border border-gold-500/25 bg-gold-500/5 p-8 text-center">
          <h3 className="font-serif text-2xl font-bold text-ivory">Want your occasion on this page?</h3>
          <p className="mx-auto mt-2 max-w-xl text-sm leading-relaxed text-white/55">
            Commission a bespoke piece or open an Aso-Ebi group order for your whole party — the house will dress everyone, from the groom to the last groomsman.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link href="/custom-order" className="btn-gold px-6 py-3">Commission A Piece</Link>
            <Link href="/asoebi" className="btn-ghost px-6 py-3">Start An Aso-Ebi Order</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
