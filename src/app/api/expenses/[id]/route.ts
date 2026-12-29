import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Fix a wrongly captured expense / remove a duplicate
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("accounting");
    const { id } = await params;
    const body = await req.json();
    const existing = await db.expense.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Expense not found", 404);
    const data: Record<string, unknown> = {};
    if (body.description) data.description = body.description;
    if (body.category && ["RENT", "SALARIES", "UTILITIES", "MATERIALS", "EQUIPMENT", "MARKETING", "TRANSPORT", "MISC"].includes(body.category)) data.category = body.category;
    if (body.amount !== undefined) data.amount = Math.max(0, parseFloat(body.amount) || 0);
    if (body.date) data.date = new Date(body.date);
    const expense = await db.expense.update({ where: { id }, data });
    return Response.json({ ok: true, expense });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("accounting");
    const { id } = await params;
    const existing = await db.expense.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Expense not found", 404);
    await db.expense.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
