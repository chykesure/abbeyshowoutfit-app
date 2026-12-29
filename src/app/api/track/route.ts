import { db } from "@/lib/db";
import { apiError } from "@/lib/auth";
import { getClientIp, rateLimit, tooMany } from "@/lib/security";

// Public order tracking, order number + email or phone lookup
export async function POST(req: Request) {
  try {
    // anti-enumeration shield: max 20 lookups per address in 5 minutes
    const ip = getClientIp(req);
    const rl = rateLimit(`track:${ip}`, 20, 5 * 60 * 1000);
    if (!rl.ok) return tooMany(rl.retryAfterSec, "Too many tracking attempts. Please wait a few minutes.");
    const { orderNo, contact } = await req.json();
    if (!orderNo || !contact) {
      return Response.json({ error: "Enter your order number and the email or phone used for the order" }, { status: 400 });
    }
    const order = await db.order.findUnique({
      where: { orderNo: orderNo.trim().toUpperCase() },
      include: {
        customer: true,
        items: true,
        payments: { orderBy: { createdAt: "desc" } },
        productionTasks: { orderBy: { createdAt: "asc" }, include: { tailor: true } },
        branch: true,
      },
    });
    if (!order) return Response.json({ error: "We could not find that order number. Check it and try again." }, { status: 404 });

    const c = contact.trim().toLowerCase();
    const cDigits = c.replace(/\D/g, "");
    const emailMatch = order.customer.email?.toLowerCase() === c;
    const phoneMatch = cDigits.length >= 4 && order.customer.phone?.replace(/\D/g, "").endsWith(cDigits);
    if (!emailMatch && !phoneMatch) {
      return Response.json({ error: "That contact does not match this order. Use the email or phone you ordered with." }, { status: 403 });
    }

    return Response.json({
      ok: true,
      order: {
        orderNo: order.orderNo,
        type: order.type,
        status: order.status,
        total: order.total,
        amountPaid: order.amountPaid,
        paymentStatus: order.paymentStatus,
        deliveryDate: order.deliveryDate,
        createdAt: order.createdAt,
        branch: order.branch?.name ?? "Abbeyshowoutfit Show Room, Ilesa",
        customerName: order.customer.name,
        items: order.items.map((i) => ({ name: i.name, qty: i.quantity, size: i.size, color: i.color, price: i.unitPrice })),
        payments: order.payments.map((p) => ({ amount: p.amount, method: p.method, status: p.status, createdAt: p.createdAt, reference: p.reference })),
        stages: order.productionTasks.map((t) => ({ stage: t.stage, status: t.status, tailor: t.tailor?.name ?? null, startedAt: t.startedAt, completedAt: t.completedAt })),
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
