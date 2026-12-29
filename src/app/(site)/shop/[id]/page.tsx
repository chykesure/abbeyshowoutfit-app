import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { getFxRates } from "@/lib/settings";
import { CATEGORY_LABELS, COMPANY } from "@/lib/utils";
import ProductDetailClient from "./ProductDetailClient";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await db.product.findUnique({ where: { id } });
  if (!product) return { title: "Product" };
  const title = `${product.name} — ${CATEGORY_LABELS[product.category] ?? "Collection"} | ${COMPANY.name}`;
  return {
    title,
    description: product.description?.slice(0, 160) ?? `Bespoke ${CATEGORY_LABELS[product.category] ?? "fashion"} handcrafted in Ilesa, Osun State since 2011.`,
    openGraph: {
      title,
      description: product.description?.slice(0, 160) ?? undefined,
      images: product.image ? [product.image] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const product = await db.product.findUnique({ where: { id } });
  if (!product) notFound();

  const [related, reviews, session, fx] = await Promise.all([
    db.product.findMany({
      where: { category: product.category, active: true, id: { not: product.id } },
      take: 4,
    }),
    db.review.findMany({
      where: { productId: product.id, approved: true },
      orderBy: { createdAt: "desc" },
      take: 24,
    }),
    getSessionUser(),
    getFxRates(),
  ]);

  let wishlisted = false;
  if (session?.role === "CUSTOMER" && session.customerId) {
    const wish = await db.wishlistItem.findUnique({
      where: { customerId_productId: { customerId: session.customerId, productId: product.id } },
      select: { id: true },
    });
    wishlisted = !!wish;
  }

  const avgRating = reviews.length > 0 ? reviews.reduce((s, r) => s + r.rating, 0) / reviews.length : null;

  return (
    <ProductDetailClient
      product={product}
      related={related}
      reviews={reviews}
      avgRating={avgRating}
      wishlisted={wishlisted}
      fx={fx}
      loggedIn={session?.role === "CUSTOMER"}
    />
  );
}
