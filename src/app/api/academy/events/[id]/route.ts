import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Academy: edit an event / retire it
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("academy");
    const { id } = await params;
    const body = await req.json();
    const existing = await db.academyEvent.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Event not found", 404);
    const data: Record<string, unknown> = {};
    if (body.title) data.title = body.title;
    if (body.description) data.description = body.description;
    if (body.type && ["SEMINAR", "WORKSHOP", "COURSE"].includes(body.type)) data.type = body.type;
    if (body.mode && ["PHYSICAL", "VIRTUAL", "HYBRID"].includes(body.mode)) data.mode = body.mode;
    if (body.facilitator) data.facilitator = body.facilitator;
    if (body.fee !== undefined) data.fee = Math.max(0, parseFloat(body.fee) || 0);
    if (body.capacity !== undefined) data.capacity = Math.max(1, parseInt(body.capacity) || 1);
    if (body.startDate) data.startDate = new Date(body.startDate);
    if (body.endDate !== undefined) data.endDate = body.endDate ? new Date(body.endDate) : null;
    if (body.location !== undefined) data.location = body.location;
    if (body.image !== undefined) data.image = body.image || null;
    if (typeof body.active === "boolean") data.active = body.active;
    const event = await db.academyEvent.update({ where: { id }, data });
    return Response.json({ ok: true, event });
  } catch (err) {
    return apiError(err);
  }
}
