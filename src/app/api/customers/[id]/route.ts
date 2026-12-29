import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Edit a customer profile when details were captured wrongly
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("customers");
    const { id } = await params;
    const body = await req.json();
    const existing = await db.customer.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Customer not found", 404);

    const data: Record<string, unknown> = {};
    if (body.name) data.name = body.name;
    if (body.phone !== undefined) data.phone = body.phone;
    if (body.whatsapp !== undefined) data.whatsapp = body.whatsapp;
    if (body.email !== undefined) data.email = body.email === "" ? null : String(body.email).toLowerCase();
    if (body.gender !== undefined) data.gender = body.gender || null;
    if (body.address !== undefined) data.address = body.address;
    if (body.city !== undefined) data.city = body.city;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.loyaltyTier && ["BRONZE", "SILVER", "GOLD", "PLATINUM"].includes(body.loyaltyTier)) data.loyaltyTier = body.loyaltyTier;

    const customer = await db.customer.update({ where: { id }, data });
    return Response.json({ ok: true, customer });
  } catch (err) {
    return apiError(err);
  }
}
