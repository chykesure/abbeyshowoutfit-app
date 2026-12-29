import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import { formatNaira } from "@/lib/utils";
import ProductManager from "./ProductManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Shop Products" };

export default async function AdminProducts() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "inventory")) return <EmptyState title="Access restricted" />;

  const [products, branches] = await Promise.all([
    db.product.findMany({ orderBy: [{ active: "desc" }, { name: "asc" }] }),
    db.branch.findMany({ where: { active: true } }),
  ]);

  const shopCount = products.filter((p) => p.active).length;
  const stockValue = products.filter((p) => p.active).reduce((s, p) => s + p.price * p.stock, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Shop & Ready To Wear</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Shop <span className="gold-text">Products</span></h1>
          <p className="mt-2 text-sm text-white/55">
            {shopCount} live pieces · stock value {formatNaira(stockValue)} · snap a new garment and the AI concierge will retouch it on a mannequin for you.
          </p>
        </div>
      </div>

      <ProductManager
        products={products.map((p) => ({
          id: p.id, name: p.name, sku: p.sku, category: p.category, price: p.price,
          comparePrice: p.comparePrice, stock: p.stock, featured: p.featured, active: p.active,
          image: p.image, description: p.description, sizes: p.sizes, colors: p.colors,
        }))}
        branches={branches.map((b) => ({ id: b.id, name: b.name }))}
      />
    </div>
  );
}
