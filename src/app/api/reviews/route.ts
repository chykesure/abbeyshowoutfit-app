import { db } from "@/lib/db";
import { getSessionUser, apiError, AuthError } from "@/lib/auth";
import { getClientIp, rateLimit, tooMany } from "@/lib/security";

// GET /api/reviews?productId=... — approved reviews for a product (public)
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const productId = url.searchParams.get("productId");
    if (!productId) return Response.json({ reviews: [] });
    const reviews = await db.review.findMany({
      where: { productId, approved: true },
      orderBy: { createdAt: "desc" },
      take: 50,
    });
    return Response.json({ reviews });
  } catch (err) {
    return apiError(err);
  }
}

// POST /api/reviews — customer submits a review, lands in the moderation queue
export async function POST(req: Request) {
  try {
    // anti-spam shield: max 5 reviews per address in 10 minutes
    const ip = getClientIp(req);
    const rl = rateLimit(`review:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.ok) return tooMany(rl.retryAfterSec, "Too many reviews submitted. Please wait a few minutes.");
    const body = await req.json();
    const { productId, name, rating, title, content, photo } = body;
    if (!productId || !content || !name) throw new AuthError("Name, product and review text are required", 400);
    const stars = Math.min(5, Math.max(1, Math.round(Number(rating) || 5)));
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) throw new AuthError("Product not found", 404);

    const session = await getSessionUser();
    let customerId: string | undefined;
    let verified = false;
    if (session?.role === "CUSTOMER" && session.customerId) {
      customerId = session.customerId;
      // verified buyer: has a DELIVERED order containing this product
      const delivered = await db.order.findFirst({
        where: {
          customerId,
          status: "DELIVERED",
          items: { some: { productId } },
        },
        select: { id: true },
      });
      verified = !!delivered;
    }

    const review = await db.review.create({
      data: {
        productId,
        customerId,
        name: String(name).slice(0, 60),
        rating: stars,
        title: title ? String(title).slice(0, 80) : null,
        content: String(content).slice(0, 1200),
        photo: photo ? String(photo) : null,
        verifiedBuyer: verified,
      },
    });
    return Response.json({ ok: true, review, verified, message: "Thank you! Your review was received and will appear once the house approves it." });
  } catch (err) {
    return apiError(err);
  }
}
