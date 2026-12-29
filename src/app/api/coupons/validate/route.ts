import { db } from "@/lib/db";
import { apiError, AuthError } from "@/lib/auth";

// POST /api/coupons/validate { code, subtotal } — used by the cart before checkout
export async function POST(req: Request) {
  try {
    const { code, subtotal } = await req.json();
    if (!code) throw new AuthError("Enter a discount code", 400);
    const clean = String(code).trim().toUpperCase();
    const coupon = await db.coupon.findUnique({ where: { code: clean } });
    if (!coupon || !coupon.active) throw new AuthError("This discount code is not valid", 400);
    if (coupon.expiresAt && coupon.expiresAt < new Date()) throw new AuthError("This discount code has expired", 400);
    if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) throw new AuthError("This discount code has been fully used", 400);
    const spend = Number(subtotal) || 0;
    if (spend < coupon.minSpend) throw new AuthError(`This code needs a minimum spend of ₦${coupon.minSpend.toLocaleString()}`, 400);
    const discount = coupon.type === "PERCENT" ? Math.round((spend * coupon.value) / 100) : Math.min(coupon.value, spend);
    return Response.json({
      ok: true,
      code: coupon.code,
      type: coupon.type,
      value: coupon.value,
      discount,
      message: coupon.type === "PERCENT" ? `${coupon.value}% off applied — you save ₦${discount.toLocaleString()}.` : `₦${discount.toLocaleString()} off applied.`,
    });
  } catch (err) {
    return apiError(err);
  }
}
