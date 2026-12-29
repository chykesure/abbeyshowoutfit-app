import type { MetadataRoute } from "next";
import { db } from "@/lib/db";

const BASE = "https://abbeyshowoutfit.com";

export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticRoutes = ["", "/shop", "/lookbook", "/custom-order", "/asoebi", "/appointments", "/academy", "/blog", "/about", "/contact", "/track", "/login", "/register"].map((p) => ({
    url: `${BASE}${p}`,
    lastModified: new Date(),
    changeFrequency: "weekly" as const,
    priority: p === "" ? 1 : 0.7,
  }));

  let productRoutes: MetadataRoute.Sitemap = [];
  let postRoutes: MetadataRoute.Sitemap = [];
  try {
    const [products, posts] = await Promise.all([
      db.product.findMany({ where: { active: true }, select: { id: true, createdAt: true }, take: 500 }),
      db.blogPost.findMany({ where: { published: true }, select: { slug: true, publishedAt: true, createdAt: true }, take: 500 }),
    ]);
    productRoutes = products.map((p) => ({ url: `${BASE}/shop/${p.id}`, lastModified: p.createdAt, changeFrequency: "weekly" as const, priority: 0.8 }));
    postRoutes = posts.map((p) => ({ url: `${BASE}/blog/${p.slug}`, lastModified: p.publishedAt ?? p.createdAt, changeFrequency: "monthly" as const, priority: 0.5 }));
  } catch {
    // database unavailable — static routes are still valid
  }

  return [...staticRoutes, ...productRoutes, ...postRoutes];
}
