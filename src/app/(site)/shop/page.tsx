import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatNaira, CATEGORY_LABELS, cx } from "@/lib/utils";
import { ProductThumb, EmptyState } from "@/components/ui";
import WishHeart from "@/components/WishHeart";
import { ShoppingBag, Search } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = { title: "Shop, Ready-Made Royal Collection" };

export default async function ShopPage({ searchParams }: { searchParams: Promise<{ category?: string; q?: string }> }) {
  const { category, q } = await searchParams;
  // SQLite `contains` is case-sensitive, so we filter the search term in JS below
  const where: Record<string, unknown> = { active: true };
  if (category) where.category = category;

  const found = await db.product.findMany({ where, orderBy: [{ featured: "desc" }, { createdAt: "asc" }] });
  const needle = (q ?? "").trim().toLowerCase();
  const products = needle
    ? found.filter((p) =>
        [p.name, p.description, p.category, p.colors]
          .filter(Boolean)
          .some((field) => String(field).toLowerCase().includes(needle))
      )
    : found;
  const categories = ["SHIRT", "AGBADA", "KAFTAN", "SENATOR", "GOWN", "ANKARA_SET", "SUIT", "BOUBOU", "TWO_PIECE", "KIDS", "ACCESSORIES"];

  // the customer's saved favourites, so hearts render pre-filled
  const session = await getSessionUser();
  let wishIds = new Set<string>();
  if (session?.role === "CUSTOMER" && session.customerId) {
    const wishes = await db.wishlistItem.findMany({ where: { customerId: session.customerId }, select: { productId: true } });
    wishIds = new Set(wishes.map((w) => w.productId));
  }

  return (
    <div className="bg-ink-900">
      <div className="border-b border-white/10 bg-ink-950 py-14 pattern-bg">
        <div className="container-lux text-center">
          <p className="kicker">The Collection</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ivory sm:text-5xl">Ready-Made <span className="gold-text">Royal Wardrobe</span></h1>
          <p className="mx-auto mt-3 max-w-xl text-sm text-white/55">Hand-finished pieces in stock now, bank transfer checkout, nationwide delivery, free returns within 3 days.</p>
        </div>
      </div>

      <div className="container-lux py-10">
        {/* search box */}
        <form action="/shop" method="get" className="mx-auto mb-6 flex max-w-xl items-center gap-0 overflow-hidden rounded-full border border-white/15 bg-ink-800 focus-within:border-gold-500/60">
          <span className="pl-4 text-white/40"><Search size={16} /></span>
          <input
            type="search"
            name="q"
            defaultValue={q ?? ""}
            placeholder="Search styles, colours, fabrics... e.g. agbada, senator, kaftan"
            className="w-full bg-transparent px-3 py-3 text-sm text-ivory placeholder:text-white/35 focus:outline-none"
          />
          {category && <input type="hidden" name="category" value={category} />}
          <button type="submit" className="btn-gold m-1 shrink-0 rounded-full px-5 py-2 text-xs">Search</button>
        </form>
        {q && (
          <p className="mb-4 text-center text-xs text-white/50">
            {products.length} result{products.length === 1 ? "" : "s"} for “{q}”
            <Link href={category ? `/shop?category=${category}` : "/shop"} className="ml-2 text-gold-400 hover:text-gold-300">Clear search</Link>
          </p>
        )}

        {/* filters */}
        <div className="flex flex-wrap gap-2.5">
          <Link href="/shop" className={cx("badge border", !category ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/60 hover:border-gold-500/40")}>
            All Pieces
          </Link>
          {categories.map((c) => (
            <Link key={c} href={`/shop?category=${c}`} className={cx("badge border", category === c ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/60 hover:border-gold-500/40")}>
              {CATEGORY_LABELS[c]}
            </Link>
          ))}
        </div>

        {products.length === 0 ? (
          <div className="mt-10"><EmptyState icon={<ShoppingBag size={28} />} title="No pieces found" hint={q ? `Nothing matches “${q}” in this category. Try another word or clear the search.` : "Try a different category."} /></div>
        ) : (
          <div className="mt-8 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
            {products.map((p) => (
              <div key={p.id} className="card-hover group relative overflow-hidden">
                <WishHeart productId={p.id} wishlisted={wishIds.has(p.id)} />
                <Link href={`/shop/${p.id}`} className="block">
                  <ProductThumb category={p.category} name={p.name} image={p.image} className="h-60 w-full" />
                </Link>
                {p.comparePrice && p.comparePrice > p.price && (
                  <span className="absolute right-12 top-3 badge bg-royal-500/90 text-white">
                    -{Math.round((1 - p.price / p.comparePrice) * 100)}%
                  </span>
                )}
                {p.stock <= 5 && p.stock > 0 && (
                  <span className="absolute right-3 top-3 badge bg-ink-950/85 text-gold-400">Only {p.stock} left</span>
                )}
                {p.stock === 0 && (
                  <div className="absolute inset-0 flex items-center justify-center bg-ink-950/75"><span className="badge bg-royal-600/90 text-white">Sold Out</span></div>
                )}
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-gold-500">{CATEGORY_LABELS[p.category]}</p>
                  <Link href={`/shop/${p.id}`} className="mt-1 line-clamp-2 min-h-[2.6rem] text-sm font-medium leading-snug text-ivory group-hover:text-gold-300">{p.name}</Link>
                  <div className="mt-2 flex items-baseline gap-2">
                    <span className="font-serif text-lg font-bold text-gold-400">{formatNaira(p.price)}</span>
                    {p.comparePrice && p.comparePrice > p.price && <span className="text-xs text-white/35 line-through">{formatNaira(p.comparePrice)}</span>}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
