import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import { Star } from "lucide-react";
import ReviewControls from "./ReviewControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Review Moderation" };

export default async function AdminReviews() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "inventory")) return <EmptyState title="Access restricted" />;

  const reviews = await db.review.findMany({
    orderBy: [{ approved: "asc" }, { createdAt: "desc" }],
    include: { product: { select: { name: true, sku: true } } },
    take: 300,
  });

  const pending = reviews.filter((r) => !r.approved).length;

  return (
    <div>
      <div>
        <p className="kicker">Client Voices</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Review <span className="gold-text">Moderation</span> <Star size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Every product review written on the website lands here first. Approve the honest ones — they become public on
          the product page with a verified-buyer badge when the client actually received that outfit.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Awaiting approval", String(pending), "moderation queue"],
          ["Published", String(reviews.filter((r) => r.approved).length), "live on product pages"],
          ["Verified buyers", String(reviews.filter((r) => r.verifiedBuyer).length), "confirmed DELIVERED orders"],
        ].map(([l, v, s]) => (
          <div key={l} className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-ivory">{v}</p>
            <p className="text-xs text-white/40">{s}</p>
          </div>
        ))}
      </div>

      {reviews.length === 0 ? (
        <div className="mt-8"><EmptyState title="No reviews yet" hint="Reviews written on product pages appear here for approval." /></div>
      ) : (
        <ReviewControls
          reviews={reviews.map((r) => ({
            id: r.id, product: r.product.name, name: r.name, rating: r.rating, title: r.title,
            content: r.content, photo: r.photo, verifiedBuyer: r.verifiedBuyer, approved: r.approved,
            createdAt: r.createdAt.toISOString(),
          }))}
        />
      )}
    </div>
  );
}
