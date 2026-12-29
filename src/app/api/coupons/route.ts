import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Coupon administration — finance team (module: accounting)
export async function GET() {
  try {
    await requireModule("accounting");
    const coupons = await db.coupon.findMany({ orderBy: { createdAt: "desc" } });
    return Response.json({ coupons });
  } catch (err) {
    return apiError(err);
  }
}

export async function POST(req: Request) {
  try {
    await requireModule("accounting");
    const body = await req.json();
    const { code, type, value, minSpend, expiresAt, usageLimit, note } = body;
    if (!code || !value) throw new AuthError("Code and value are required", 400);
    const cleanCode = String(code).trim().toUpperCase().replace(/\s+/g, "");
    const exists = await db.coupon.findUnique({ where: { code: cleanCode } });
    if (exists) throw new AuthError("A coupon with this code already exists", 400);
    const coupon = await db.coupon.create({
      data: {
        code: cleanCode,
        type: type === "FIXED" ? "FIXED" : "PERCENT",
        value: Number(value),
        minSpend: Number(minSpend) || 0,
        expiresAt: expiresAt ? new Date(expiresAt) : null,
        usageLimit: Number(usageLimit) || 0,
        note: note ? String(note).slice(0, 200) : null,
      },
    });
    return Response.json({ ok: true, coupon });
  } catch (err) {
    return apiError(err);
  }
}

export async function PATCH(req: Request) {
  try {
    await requireModule("accounting");
    const { id, active, value, minSpend, expiresAt, usageLimit } = await req.json();
    if (!id) throw new AuthError("Coupon id required", 400);
    const coupon = await db.coupon.update({
      where: { id },
      data: {
        active: active !== undefined ? !!active : undefined,
        value: value !== undefined ? Number(value) : undefined,
        minSpend: minSpend !== undefined ? Number(minSpend) : undefined,
        expiresAt: expiresAt !== undefined ? (expiresAt ? new Date(expiresAt) : null) : undefined,
        usageLimit: usageLimit !== undefined ? Number(usageLimit) : undefined,
      },
    });
    return Response.json({ ok: true, coupon });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    await requireModule("accounting");
    const { id } = await req.json();
    if (!id) throw new AuthError("Coupon id required", 400);
    await db.coupon.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
