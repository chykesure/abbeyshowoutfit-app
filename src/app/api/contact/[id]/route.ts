import { db } from "@/lib/db";
import { getSessionUser, canAccess, apiError } from "@/lib/auth";

// PATCH: mark a customer message handled / unhandled
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user || !canAccess(user, "customers")) {
      return Response.json({ error: "Not allowed" }, { status: 403 });
    }
    const { id } = await params;
    const body = await req.json().catch(() => ({}));
    const message = await db.contactMessage.update({
      where: { id },
      data: { handled: !!body.handled },
    });
    return Response.json({ ok: true, message });
  } catch (err) {
    return apiError(err);
  }
}

// DELETE: remove a message permanently
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await getSessionUser();
    if (!user || !canAccess(user, "customers")) {
      return Response.json({ error: "Not allowed" }, { status: 403 });
    }
    const { id } = await params;
    await db.contactMessage.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
