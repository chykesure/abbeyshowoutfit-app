import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Fabric inventory: create a new line
export async function POST(req: Request) {
  try {
    const staff = await requireModule("inventory");
    const body = await req.json();
    if (!body.name || !body.type || !body.color) throw new AuthError("Name, type and colour are required", 400);
    const fabric = await db.fabric.create({
      data: {
        name: body.name,
        code: body.code || `FAB-${Date.now().toString(36).toUpperCase().slice(-6)}`,
        type: body.type,
        color: body.color,
        unit: body.unit || "yards",
        quantity: Math.max(0, parseFloat(body.quantity) || 0),
        reorderLevel: Math.max(0, parseFloat(body.reorderLevel) || 10),
        unitPrice: Math.max(0, parseFloat(body.unitPrice) || 0),
        branchId: staff.branchId,
        supplierId: body.supplierId || null,
      },
    });
    return Response.json({ ok: true, fabric });
  } catch (err) {
    return apiError(err);
  }
}
