import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

const CATEGORIES = ["SHIRT", "AGBADA", "KAFTAN", "SENATOR", "GOWN", "ANKARA_SET", "SUIT", "BOUBOU", "TWO_PIECE", "KIDS", "ACCESSORIES"];

// Update a product: price, stock, photo, visibility, etc.
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("inventory");
    const { id } = await params;
    const body = await req.json();

    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Product not found", 404);

    const data: Record<string, unknown> = {};
    if (body.name?.trim()) data.name = body.name.trim();
    if (body.description !== undefined) data.description = body.description?.trim() || null;
    if (body.category && CATEGORIES.includes(body.category)) data.category = body.category;
    if (body.price !== undefined && Number(body.price) > 0) data.price = Number(body.price);
    if (body.comparePrice !== undefined) data.comparePrice = body.comparePrice ? Number(body.comparePrice) : null;
    if (body.stock !== undefined && Number.isFinite(Number(body.stock))) data.stock = Math.max(0, Number(body.stock));
    if (body.sizes?.trim()) data.sizes = body.sizes.trim();
    if (body.colors !== undefined) data.colors = body.colors?.trim() || "";
    if (body.image !== undefined) data.image = body.image || null;
    if (typeof body.featured === "boolean") data.featured = body.featured;
    if (typeof body.active === "boolean") data.active = body.active;

    await db.product.update({ where: { id }, data });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}

// Soft-delete: hide a product from the shop without breaking order history
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("inventory");
    const { id } = await params;
    const existing = await db.product.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Product not found", 404);
    await db.product.update({ where: { id }, data: { active: false, featured: false } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
