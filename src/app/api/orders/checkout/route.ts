import { db } from "@/lib/db";
import { getSessionUser, apiError } from "@/lib/auth";
import { generateOrderNo } from "@/lib/utils";

// Checkout, creates a READY_MADE order from cart items with bank-transfer payment flow.
// Supports discount coupons and loyalty-points redemption (1 point = 10 naira).
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { items, customer, couponCode, pointsToRedeem } = body;
    if (!Array.isArray(items) || items.length === 0) {
      return Response.json({ error: "Your cart is empty" }, { status: 400 });
    }
    if (!customer?.name || !customer?.email || !customer?.phone) {
      return Response.json({ error: "Name, email and phone are required" }, { status: 400 });
    }

    // resolve products, validate stock
    const productIds = items.map((i: { productId: string }) => i.productId);
    const products = await db.product.findMany({ where: { id: { in: productIds } } });
    const pMap = new Map(products.map((p) => [p.id, p]));
    for (const it of items) {
      const p = pMap.get(it.productId);
      if (!p) return Response.json({ error: `Product not found: ${it.productId}` }, { status: 400 });
      if (p.stock < it.qty) return Response.json({ error: `Insufficient stock for ${p.name}` }, { status: 400 });
    }

    // find-or-create customer by email
    let cust = await db.customer.findUnique({ where: { email: customer.email.toLowerCase() } });
    if (!cust) {
      const session = await getSessionUser();
      cust = await db.customer.create({
        data: {
          name: customer.name,
          email: customer.email.toLowerCase(),
          phone: customer.phone,
          address: customer.address || null,
          city: customer.city || null,
          userId: session?.role === "CUSTOMER" ? session.id : undefined,
        },
      });
    }

    const subtotal = items.reduce((s: number, it: { productId: string; qty: number }) => {
      const p = pMap.get(it.productId);
      return s + (p ? p.price * it.qty : 0);
    }, 0);

    // ---- discount coupon ----
    let couponDiscount = 0;
    let appliedCoupon: { code: string } | null = null;
    if (couponCode) {
      const clean = String(couponCode).trim().toUpperCase();
      const coupon = await db.coupon.findUnique({ where: { code: clean } });
      if (!coupon || !coupon.active) return Response.json({ error: "This discount code is not valid" }, { status: 400 });
      if (coupon.expiresAt && coupon.expiresAt < new Date()) return Response.json({ error: "This discount code has expired" }, { status: 400 });
      if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) return Response.json({ error: "This discount code has been fully used" }, { status: 400 });
      if (subtotal < coupon.minSpend) return Response.json({ error: `This code needs a minimum spend of ₦${coupon.minSpend.toLocaleString()}` }, { status: 400 });
      couponDiscount = coupon.type === "PERCENT" ? Math.round((subtotal * coupon.value) / 100) : Math.min(coupon.value, subtotal);
      appliedCoupon = { code: coupon.code };
      await db.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } });
    }

    // ---- loyalty points redemption (must be the account owner) ----
    let pointsDiscount = 0;
    let pointsUsed = 0;
    const session = await getSessionUser();
    if (pointsToRedeem && session?.role === "CUSTOMER" && session.customerId && cust.userId === session.id) {
      const owner = await db.customer.findUnique({ where: { id: cust.id }, select: { loyaltyPoints: true } });
      const requested = Math.max(0, Math.floor(Number(pointsToRedeem) || 0));
      pointsUsed = Math.min(requested, owner?.loyaltyPoints ?? 0);
      if (pointsUsed > 0) {
        pointsDiscount = Math.min(pointsUsed * 10, subtotal - couponDiscount); // 1 pt = ₦10, never below zero
        if (pointsDiscount > 0) {
          await db.customer.update({ where: { id: cust.id }, data: { loyaltyPoints: { decrement: pointsUsed } } });
        } else {
          pointsUsed = 0;
        }
      }
    }

    const discount = couponDiscount + pointsDiscount;
    const deliveryFee = subtotal > 150000 ? 0 : 3500;
    const total = Math.max(0, subtotal - discount) + deliveryFee;

    const branch = customer.branch
      ? await db.branch.findUnique({ where: { code: customer.branch } })
      : await db.branch.findFirst({ where: { isHeadQuarter: true } });

    const orderNo = generateOrderNo();
    const order = await db.order.create({
      data: {
        orderNo,
        type: "READY_MADE",
        channel: "ONLINE",
        customerId: cust.id,
        branchId: branch?.id ?? null,
        status: "PENDING",
        subtotal,
        discount,
        deliveryFee,
        total,
        amountPaid: 0,
        paymentStatus: "UNPAID",
        couponCode: appliedCoupon?.code ?? null,
        pointsRedeemed: pointsUsed,
        deliveryAddress: customer.address ? `${customer.address}, ${customer.city ?? ""}` : null,
        deliveryDate: new Date(Date.now() + 5 * 24 * 3600 * 1000),
        notes: `Placed from website by ${customer.name} (${customer.phone})${appliedCoupon ? ` · coupon ${appliedCoupon.code}` : ""}${pointsUsed ? ` · ${pointsUsed} loyalty points redeemed` : ""}`,
        items: {
          create: items.map((it: { productId: string; qty: number; size?: string; color?: string }) => {
            const p = pMap.get(it.productId)!;
            return {
              productId: p.id,
              name: p.name,
              quantity: it.qty,
              unitPrice: p.price,
              size: it.size || null,
              color: it.color || null,
            };
          }),
        },
      },
    });

    // notification for the whole management team
    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: "New online order placed (Website)",
        message: `${orderNo} · ${formatCustomerName(customer.name)} · ${total.toLocaleString()} naira, awaiting bank transfer to Zenith Bank 1213661569. Placed from the website, now on your dashboard for processing.`,
        type: "INFO",
        link: "/admin/orders?channel=ONLINE",
      },
    });

    return Response.json({ ok: true, orderNo: order.orderNo, total });
  } catch (err) {
    return apiError(err);
  }
}

function formatCustomerName(name: string) {
  return name.length > 24 ? name.slice(0, 24) + "…" : name;
}
