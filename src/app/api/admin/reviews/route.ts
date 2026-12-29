import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Review moderation — shop products team (module: inventory)
export async function PATCH(req: Request) {
  try {
    await requireModule("inventory");
    const { id, approved } = await req.json();
    if (!id) throw new AuthError("Review id required", 400);
    const review = await db.review.update({
      where: { id },
      data: { approved: !!approved },
      include: { product: { select: { name: true } } },
    });
    return Response.json({ ok: true, review, message: approved ? `Review published on ${review.product.name}.` : "Review hidden." });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireModule("inventory");
    const { id } = await req.json();
    if (!id) throw new AuthError("Review id required", 400);
    await db.review.delete({ where: { id } });
    return Response.json({ ok: true, message: "Review deleted." });
  } catch (err) {
    return apiError(err);
  }
}
