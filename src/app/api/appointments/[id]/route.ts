import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Admin appointment controls — CRM team (module: customers)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("customers");
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (body.status && ["SCHEDULED", "COMPLETED", "CANCELLED"].includes(body.status)) data.status = body.status;
    if (body.date) data.date = new Date(body.date);
    if (body.time !== undefined) data.time = body.time || null;
    if (body.notes !== undefined) data.notes = body.notes;
    const appointment = await db.appointment.update({ where: { id }, data });
    return Response.json({ ok: true, appointment });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("customers");
    const { id } = await params;
    await db.appointment.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
