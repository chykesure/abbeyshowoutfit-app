import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Book a new expense
export async function POST(req: Request) {
  try {
    const staff = await requireModule("accounting");
    const body = await req.json();
    const amount = parseFloat(body.amount);
    if (!body.description || !amount || amount <= 0) throw new AuthError("Description and a valid amount are required", 400);
    if (!["RENT", "SALARIES", "UTILITIES", "MATERIALS", "EQUIPMENT", "MARKETING", "TRANSPORT", "MISC"].includes(body.category)) {
      throw new AuthError("Pick a valid expense category", 400);
    }
    const expense = await db.expense.create({
      data: {
        description: body.description,
        category: body.category,
        amount,
        branchId: body.branchId || staff.branchId,
        createdById: staff.id,
        date: body.date ? new Date(body.date) : new Date(),
      },
    });
    return Response.json({ ok: true, expense });
  } catch (err) {
    return apiError(err);
  }
}
