import { db } from "@/lib/db";
import { requireStaff, apiError } from "@/lib/auth";

// GET /api/admin/search?q=... — one box that finds anything: orders, customers, products, fabrics, staff
export async function GET(req: Request) {
  try {
    await requireStaff();
    const url = new URL(req.url);
    const q = (url.searchParams.get("q") ?? "").trim();
    if (q.length < 2) return Response.json({ orders: [], customers: [], products: [], fabrics: [] });
    const like = { contains: q };

    const [orders, customers, products, fabrics] = await Promise.all([
      db.order.findMany({
        where: { OR: [{ orderNo: like }, { customer: { is: { name: like } } }, { customer: { is: { phone: like } } }] },
        take: 8,
        orderBy: { createdAt: "desc" },
        select: { id: true, orderNo: true, status: true, total: true, type: true, customer: { select: { name: true, phone: true } } },
      }),
      db.customer.findMany({
        where: { OR: [{ name: like }, { phone: like }, { email: like }] },
        take: 8,
        orderBy: { createdAt: "desc" },
        select: { id: true, name: true, phone: true, email: true, loyaltyTier: true },
      }),
      db.product.findMany({
        where: { OR: [{ name: like }, { sku: like }] },
        take: 8,
        select: { id: true, name: true, sku: true, price: true, stock: true },
      }),
      db.fabric.findMany({
        where: { OR: [{ name: like }, { code: like }] },
        take: 6,
        select: { id: true, name: true, code: true, quantity: true },
      }),
    ]);
    return Response.json({ orders, customers, products, fabrics });
  } catch (err) {
    return apiError(err);
  }
}
