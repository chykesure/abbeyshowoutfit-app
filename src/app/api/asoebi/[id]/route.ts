import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Admin controls for Aso-Ebi groups — sales team (module: orders)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("orders");
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (body.status && ["OPEN", "CLOSED", "FULFILLED"].includes(body.status)) data.status = body.status;
    if (body.bulkPrice !== undefined) data.bulkPrice = body.bulkPrice === null || body.bulkPrice === "" ? null : Number(body.bulkPrice);
    if (body.deadline) data.deadline = new Date(body.deadline);
    if (body.notes !== undefined) data.notes = body.notes;
    const group = await db.asoEbiGroup.update({ where: { id }, data });
    return Response.json({ ok: true, group });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("orders");
    const { id } = await params;
    await db.asoEbiMember.deleteMany({ where: { groupId: id } });
    await db.asoEbiGroup.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}

// PATCH member paid flag lives here too: POST /api/asoebi/[id]?memberId=...
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("orders");
    await params; // group id only used for sanity
    const { memberId, paid, orderNo } = await req.json();
    if (!memberId) throw new AuthError("memberId required", 400);
    const member = await db.asoEbiMember.update({
      where: { id: memberId },
      data: { paid: paid !== undefined ? !!paid : undefined, orderNo: orderNo ?? undefined },
    });
    return Response.json({ ok: true, member });
  } catch (err) {
    return apiError(err);
  }
}
