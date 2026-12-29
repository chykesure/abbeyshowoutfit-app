import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Edit a fabric line and/or adjust its stock (movement is logged)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireModule("inventory");
    const { id } = await params;
    const body = await req.json();
    const fabric = await db.fabric.findUnique({ where: { id } });
    if (!fabric) throw new AuthError("Fabric not found", 404);

    const data: Record<string, unknown> = {};
    if (body.name) data.name = body.name;
    if (body.type) data.type = body.type;
    if (body.color) data.color = body.color;
    if (body.unit) data.unit = body.unit;
    if (body.reorderLevel !== undefined) data.reorderLevel = Math.max(0, parseFloat(body.reorderLevel) || 0);
    if (body.unitPrice !== undefined) data.unitPrice = Math.max(0, parseFloat(body.unitPrice) || 0);
    if (body.supplierId !== undefined) data.supplierId = body.supplierId || null;

    // stock movement: IN (delivery), OUT (used), ADJUSTMENT (correction)
    const qty = body.quantity !== undefined ? parseFloat(body.quantity) : null;
    if (qty !== null && Number.isFinite(qty) && qty !== fabric.quantity) {
      const type = body.movementType === "IN" || body.movementType === "OUT" || body.movementType === "ADJUSTMENT" ? body.movementType : (qty > fabric.quantity ? "IN" : "OUT");
      data.quantity = Math.max(0, qty);
      await db.stockMovement.create({
        data: {
          fabricId: id,
          type,
          quantity: Math.abs(qty - fabric.quantity),
          reference: `Manual ${type.toLowerCase()} by ${staff.name}`,
          note: body.movementNote || null,
          createdById: staff.id,
        },
      });
    }

    const updated = await db.fabric.update({ where: { id }, data });
    return Response.json({ ok: true, fabric: updated });
  } catch (err) {
    return apiError(err);
  }
}
