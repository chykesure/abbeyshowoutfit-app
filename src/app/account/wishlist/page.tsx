import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatNaira, CATEGORY_LABELS } from "@/lib/utils";
import { ProductThumb } from "@/components/ui";
import { EmptyState } from "@/components/ui";
import { redirect } from "next/navigation";
import { Heart } from "lucide-react";
import WishlistActions from "./WishlistActions";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Wishlist" };

export default async function WishlistPage() {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "CUSTOMER") redirect("/admin");

  const items = await db.wishlistItem.findMany({
    where: { customerId: user.customerId ?? "" },
    orderBy: { createdAt: "desc" },
    include: { product: { select: { id: true, name: true, price: true, image: true, category: true, stock: true, fabric: true } } },
  });

  return (
    <div className="bg-ink-900">
      <div className="container-lux py-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="kicker">Saved For Later</p>
            <h1 className="mt-1 font-serif text-3xl font-black text-ivory">My <span className="gold-text">Wishlist</span></h1>
          </div>
          <WishlistActions items={items.map((i) => ({ name: i.product.name, price: i.product.price }))} />
        </div>

        {items.length === 0 ? (
          <div className="mt-8">
            <EmptyState icon={<Heart size={30} className="text-royal-400" />} title="Nothing saved yet" hint="Tap the heart on any outfit in the shop to keep it here for later." />
            <div className="mt-6 text-center">
              <Link href="/shop" className="btn-gold px-6 py-3">Browse The Collection</Link>
            </div>
          </div>
        ) : (
          <div className="mt-8 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {items.map(({ product: p }) => (
              <div key={p.id} className="card-hover group overflow-hidden">
                <Link href={`/shop/${p.id}`}>
                  <ProductThumb category={p.category} name={p.name} image={p.image} className="h-64 w-full" />
                </Link>
                <div className="p-4">
                  <p className="text-[10px] font-semibold uppercase tracking-[0.2em] text-gold-500">{CATEGORY_LABELS[p.category] ?? p.category}</p>
                  <Link href={`/shop/${p.id}`} className="mt-1 line-clamp-1 text-sm font-medium text-ivory hover:text-gold-300">{p.name}</Link>
                  <p className="mt-1 font-serif font-bold text-gold-400">{formatNaira(p.price)}</p>
                  <p className={p.stock === 0 ? "mt-1 text-[11px] text-royal-400" : "mt-1 text-[11px] text-emerald-400"}>
                    {p.stock === 0 ? "Sold out in store" : `${p.stock} in store`}
                  </p>
                  {p.stock > 0 && (
                    <Link href={`/shop/${p.id}`} className="btn-gold mt-3 w-full justify-center py-2 text-xs">View & Order</Link>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
