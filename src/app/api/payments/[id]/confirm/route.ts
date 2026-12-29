import { db } from "@/lib/db";
import { requireStaff, apiError, AuthError } from "@/lib/auth";

// Staff confirms/rejects a customer-submitted bank transfer payment
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const staff = await requireStaff();
    const { id } = await params;
    const body = await req.json();
    if (!["ACCOUNTANT", "MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER"].includes(staff.role)) {
      throw new AuthError("Only finance/management can confirm payments", 403);
    }
    const payment = await db.payment.findUnique({ where: { id } });
    if (!payment) throw new AuthError("Payment not found", 404);
    const order = await db.order.findUnique({ where: { id: payment.orderId } });
    if (!order) throw new AuthError("Order not found", 404);

    const status = body.status === "CONFIRMED" ? "CONFIRMED" : "REJECTED";
    await db.payment.update({
      where: { id },
      data: { status, confirmedById: staff.id, confirmedAt: new Date() },
    });

    if (status === "CONFIRMED" && payment.status !== "CONFIRMED") {
      const amountPaid = order.amountPaid + payment.amount;
      const balance = order.total - amountPaid;
      const paymentStatus = balance <= 0 ? "PAID" : order.paymentStatus === "UNPAID" ? "DEPOSIT" : "PARTIAL";
      const newStatus = order.status === "PENDING" ? "CONFIRMED" : order.status;
      await db.order.update({
        where: { id: order.id },
        data: { amountPaid, paymentStatus, status: newStatus },
      });

      // loyalty ledger: 1 point per 1,000 naira confirmed, lifetime spend updated
      const custForPoints = await db.customer.findUnique({ where: { id: order.customerId }, select: { id: true, loyaltyPoints: true, loyaltyTier: true } });
      if (custForPoints) {
        const earned = Math.floor(payment.amount / 1000);
        const newSpentLifetime = await db.customer.update({
          where: { id: custForPoints.id },
          data: { totalSpent: { increment: payment.amount }, loyaltyPoints: { increment: earned } },
          select: { totalSpent: true, loyaltyPoints: true },
        });
        // tier promotion: BRONZE < 100k <= SILVER < 400k <= GOLD < 1m <= PLATINUM
        const tier = newSpentLifetime.totalSpent >= 1_000_000 ? "PLATINUM" : newSpentLifetime.totalSpent >= 400_000 ? "GOLD" : newSpentLifetime.totalSpent >= 100_000 ? "SILVER" : "BRONZE";
        if (tier !== custForPoints.loyaltyTier) {
          await db.customer.update({ where: { id: custForPoints.id }, data: { loyaltyTier: tier } });
        }
        void earned;
      }

      // bespoke order: open the first production task so the outfit enters the pipeline immediately
      const taskCount = await db.productionTask.count({ where: { orderId: order.id } });
      if (order.type === "CUSTOM" && newStatus === "CONFIRMED" && taskCount === 0) {
        await db.productionTask.create({
          data: {
            orderId: order.id,
            stage: "CUTTING",
            status: "PENDING",
            deadline: order.deliveryDate,
            notes: "Initial cutting stage, opened automatically on confirmed payment",
            assignedById: staff.id,
          },
        });
        await db.notification.create({
          data: {
            role: "PRODUCTION_MANAGER,TAILOR",
            title: "New job on the production board",
            message: `${order.orderNo} payment is confirmed and the cloth is ready for cutting. Open the production board to assign a tailor.`,
            type: "INFO",
            link: "/admin/production",
          },
        });
      }

      const cust = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true } });
      await db.notification.create({
        data: {
          userId: cust?.userId ?? null,
          title: `Payment confirmed, ${order.orderNo}`,
          message: `Your transfer of ${payment.amount.toLocaleString()} naira was verified. ${order.type === "CUSTOM" ? "Your bespoke outfit has entered production, follow every stage from your dashboard." : newStatus === "CONFIRMED" ? "Your outfit is now being prepared for delivery." : balance <= 0 ? "Order fully settled. Thank you!" : `Balance remains ${balance.toLocaleString()} naira.`}`,
          type: "SUCCESS",
          link: "/account",
        },
      });
    }

    if (status === "REJECTED" && payment.status === "PENDING") {
      const cust = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true } });
      await db.notification.create({
        data: {
          userId: cust?.userId ?? null,
          title: `Payment not verified, ${order.orderNo}`,
          message: `The transfer of ${payment.amount.toLocaleString()} naira could not be verified${body.reason ? `: ${body.reason}` : ""}. Please WhatsApp us on +234 703 318 5865 with your receipt so we can resolve it quickly.`,
          type: "WARNING",
          link: "/account",
        },
      });
    }
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
