import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Correct branch details (address, phone, contact lines move sometimes)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("branches");
    const { id } = await params;
    const body = await req.json();
    const existing = await db.branch.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Branch not found", 404);
    const data: Record<string, unknown> = {};
    if (body.name) data.name = body.name;
    if (body.address !== undefined) data.address = body.address;
    if (body.city !== undefined) data.city = body.city;
    if (body.state !== undefined) data.state = body.state;
    if (body.phone !== undefined) data.phone = body.phone;
    if (body.email !== undefined) data.email = body.email;
    if (body.active !== undefined) data.active = !!body.active;
    const branch = await db.branch.update({ where: { id }, data });
    return Response.json({ ok: true, branch });
  } catch (err) {
    return apiError(err);
  }
}
