import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Academy: manage a registration (confirm, mark attended, record payment)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("academy");
    const { id } = await params;
    const body = await req.json();
    const existing = await db.academyRegistration.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Registration not found", 404);
    const data: Record<string, unknown> = {};
    if (typeof body.paid === "boolean") data.paid = body.paid;
    if (body.status && ["REGISTERED", "CONFIRMED", "ATTENDED", "CANCELLED"].includes(body.status)) data.status = body.status;
    const reg = await db.academyRegistration.update({ where: { id }, data });
    return Response.json({ ok: true, registration: reg });
  } catch (err) {
    return apiError(err);
  }
}
