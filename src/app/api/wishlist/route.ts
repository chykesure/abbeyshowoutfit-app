import { db } from "@/lib/db";
import { getSessionUser, requireUser, apiError, AuthError } from "@/lib/auth";

// GET /api/wishlist — the signed-in customer's favourites
export async function GET() {
  try {
    const user = await requireUser();
    if (!user.customerId) return Response.json({ items: [] });
    const items = await db.wishlistItem.findMany({
      where: { customerId: user.customerId },
      orderBy: { createdAt: "desc" },
      include: { product: { select: { id: true, name: true, price: true, image: true, category: true, stock: true, images: true } } },
    });
    return Response.json({ items });
  } catch (err) {
    return apiError(err);
  }
}

// GET /api/wishlist?ids=1 — light mode: just product ids (used by shop pages)
export async function HEAD() {
  return new Response(null, { status: 204 });
}

// POST { productId } — toggle add/remove
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    if (user.role !== "CUSTOMER" || !user.customerId) throw new AuthError("Wishlist is for customer accounts — please login as a customer.", 403);
    const { productId } = await req.json();
    const product = await db.product.findUnique({ where: { id: productId } });
    if (!product) throw new AuthError("Product not found", 404);
    const existing = await db.wishlistItem.findUnique({
      where: { customerId_productId: { customerId: user.customerId, productId } },
    });
    if (existing) {
      await db.wishlistItem.delete({ where: { id: existing.id } });
      return Response.json({ ok: true, wishlisted: false });
    }
    await db.wishlistItem.create({ data: { customerId: user.customerId, productId } });
    return Response.json({ ok: true, wishlisted: true });
  } catch (err) {
    return apiError(err);
  }
}

// DELETE { productId } — explicit remove
export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const { productId } = await req.json();
    await db.wishlistItem.deleteMany({ where: { customerId: user.customerId ?? "", productId } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}

void getSessionUser;
