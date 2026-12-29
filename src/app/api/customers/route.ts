import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Customers CRUD for the CRM (fix errors customers report about their profiles)
export async function GET() {
  try {
    await requireModule("customers");
    const customers = await db.customer.findMany({ orderBy: { createdAt: "desc" } });
    return Response.json({ customers });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(req: Request) {
  try {
    const staff = await requireModule("customers");
    const body = await req.json();
    if (!body.name || !body.phone) throw new AuthError("Name and phone are required", 400);
    const customer = await db.customer.create({
      data: {
        name: body.name,
        phone: body.phone,
        whatsapp: body.whatsapp || body.phone,
        email: body.email?.toLowerCase() || undefined,
        gender: body.gender || null,
        address: body.address || null,
        city: body.city || null,
        notes: body.notes || null,
        branchId: staff.branchId,
      },
    });
    return Response.json({ ok: true, customer });
  } catch (err) {
    return apiError(err);
  }
}
