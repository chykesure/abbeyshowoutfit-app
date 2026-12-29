import { db } from "@/lib/db";
import { requireUser, requireStaff, apiError, AuthError } from "@/lib/auth";

// Order detail access (owner or staff) + staff status updates
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaff();
    const { id } = await params;
    const body = await req.json();
    const order = await db.order.findUnique({ where: { id } });
    if (!order) throw new AuthError("Order not found", 404);

    const allowed = ["MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER", "ACCOUNTANT"];
    if (!allowed.includes(staff.role)) throw new AuthError("You cannot modify orders", 403);

    const data: Record<string, unknown> = {};
    if (body.status) data.status = body.status;
    if (body.deliveryDate) data.deliveryDate = new Date(body.deliveryDate);
    if (body.priority) data.priority = body.priority;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.quotationPrice) data.quotationPrice = parseFloat(body.quotationPrice);

    const updated = await db.order.update({ where: { id }, data });

    // Kick off the production pipeline the moment an order is confirmed or
    // enters production: create the initial CUTTING task if none exists yet.
    if ((body.status === "CONFIRMED" || body.status === "IN_PRODUCTION") && body.status !== order.status) {
      const taskCount = await db.productionTask.count({ where: { orderId: id } });
      if (taskCount === 0) {
        await db.productionTask.create({
          data: {
            orderId: id,
            stage: "CUTTING",
            status: "PENDING",
            deadline: updated.deliveryDate,
            notes: "Initial cutting stage, opened automatically on confirmation",
            assignedById: staff.id,
          },
        });
        await db.notification.create({
          data: {
            role: "PRODUCTION_MANAGER,TAILOR",
            title: "New job on the production board",
            message: `${order.orderNo} is confirmed and ready for cutting. Deadline: ${updated.deliveryDate ? updated.deliveryDate.toISOString().slice(0, 10) : "flexible"}.`,
            type: "INFO",
            link: "/admin/production",
          },
        });
      }
    }

    // notify customer on status change
    if (body.status && body.status !== order.status) {
      const cust = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true, name: true } });
      await db.notification.create({
        data: {
          userId: cust?.userId ?? null,
          title: `Order ${order.orderNo} update`,
          message: `Your order status changed to ${body.status.replace("_", " ")}.`,
          type: "INFO",
          link: "/account",
        },
      });

      // delivered: celebrate + invite the customer to rate the outfit (once)
      if (body.status === "DELIVERED" && !order.reviewRequested) {
        await db.order.update({ where: { id }, data: { reviewRequested: true } });
        const firstItem = await db.orderItem.findFirst({ where: { orderId: id }, select: { name: true } });
        await db.notification.create({
          data: {
            userId: cust?.userId ?? null,
            title: `How does your ${firstItem?.name ?? "outfit"} fit, ${cust?.name?.split(" ")[0] ?? ""}?`,
            message: `Thank you for dressing with Abbeyshowoutfit. Your ${order.orderNo} has been delivered — we would love your honest review. Kindly rate your experience from your orders page; every review is read by the house.`,
            type: "SUCCESS",
            link: "/account/orders",
          },
        });
      }
    }
    return Response.json({ ok: true, order: updated });
  } catch (err) {
    return apiError(err);
  }
}
