import { db } from "@/lib/db";
import { requireUser, requireStaff, apiError, AuthError } from "@/lib/auth";

// POST: customer submits a bank-transfer payment claim; staff confirms via PATCH.
// When a STAFF member records a counter payment (cash/POS/verified transfer) it
// is confirmed immediately, no second click needed.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireUser();
    const { id } = await params;
    const body = await req.json();
    const order = await db.order.findUnique({ where: { id } });
    if (!order) throw new AuthError("Order not found", 404);
    if (user.role === "CUSTOMER") {
      if (!user.customerId || order.customerId !== user.customerId) throw new AuthError("Not your order", 403);
    }
    const amount = parseFloat(body.amount);
    if (!amount || amount <= 0) throw new AuthError("Enter a valid amount", 400);

    const canSelfConfirm = user.role !== "CUSTOMER" &&
      ["SALES_OFFICER", "BRANCH_MANAGER", "MANAGING_DIRECTOR", "GENERAL_MANAGER", "ACCOUNTANT"].includes(user.role);
    const immediate = canSelfConfirm && body.status === "CONFIRMED";

    const payment = await db.payment.create({
      data: {
        orderId: id,
        amount,
        method: body.method || "BANK_TRANSFER",
        reference: body.reference || null,
        bankName: body.bankName || null,
        status: immediate ? "CONFIRMED" : "PENDING",
        confirmedById: immediate ? user.id : null,
        confirmedAt: immediate ? new Date() : null,
        proofNote: body.proofNote || (immediate ? `Recorded at the counter by ${user.name}` : `Submitted by ${user.name} via portal`),
      },
    });

    if (immediate) {
      const amountPaid = order.amountPaid + amount;
      const balance = order.total - amountPaid;
      const paymentStatus = balance <= 0 ? "PAID" : order.paymentStatus === "UNPAID" ? (amountPaid >= order.total * 0.5 ? "DEPOSIT" : "PARTIAL") : "PARTIAL";
      const newStatus = order.status === "PENDING" && balance < order.total ? "CONFIRMED" : order.status;
      const updated = await db.order.update({
        where: { id },
        data: { amountPaid, paymentStatus, status: newStatus },
      });
      // confirmed straight away → open the initial cutting task
      const taskCount = await db.productionTask.count({ where: { orderId: id } });
      if (newStatus === "CONFIRMED" && taskCount === 0) {
        await db.productionTask.create({
          data: {
            orderId: id,
            stage: "CUTTING",
            status: "PENDING",
            deadline: updated.deliveryDate,
            notes: "Initial cutting stage, opened automatically on deposit",
            assignedById: user.id,
          },
        });
        await db.notification.create({
          data: {
            role: "PRODUCTION_MANAGER,TAILOR",
            title: "New job on the production board",
            message: `${order.orderNo} received its deposit and is ready for cutting.`,
            type: "INFO",
            link: "/admin/production",
          },
        });
      }
      const cust = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true } });
      await db.notification.create({
        data: {
          userId: cust?.userId ?? null,
          title: `Payment received, ${order.orderNo}`,
          message: `We received ${amount.toLocaleString()} naira. ${balance <= 0 ? "Order fully settled." : "Balance remains " + balance.toLocaleString() + " naira."}`,
          type: "SUCCESS",
          link: "/account",
        },
      });
    } else {
      await db.notification.create({
        data: {
          role: "ACCOUNTANT,MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
          title: "Payment awaiting confirmation",
          message: `${order.orderNo}: ${amount.toLocaleString()} naira submitted by ${user.name}. Verify in the bank and confirm in Orders & Sales.`,
          type: "WARNING",
          link: `/admin/orders/${id}`,
        },
      });
    }
    return Response.json({ ok: true, payment });
  } catch (err) {
    return apiError(err);
  }
}

// PATCH: staff confirm/reject a payment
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
      data: {
        status,
        confirmedById: staff.id,
        confirmedAt: new Date(),
        proofNote: body.proofNote ?? payment.proofNote,
      },
    });

    if (status === "CONFIRMED" && payment.status !== "CONFIRMED") {
      const amountPaid = order.amountPaid + payment.amount;
      const balance = order.total - amountPaid;
      const paymentStatus = balance <= 0 ? "PAID" : order.paymentStatus === "UNPAID" ? (amountPaid >= order.total * 0.5 ? "DEPOSIT" : "PARTIAL") : "PARTIAL";
      // auto-confirm order when a deposit lands on a pending order
      const newStatus = order.status === "PENDING" && balance < order.total ? "CONFIRMED" : order.status;
      await db.order.update({
        where: { id: order.id },
        data: { amountPaid, paymentStatus, status: newStatus },
      });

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
            message: `${order.orderNo} payment is confirmed and the cloth is ready for cutting.`,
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
          message: `We received your transfer of ${payment.amount.toLocaleString()} naira. ${order.type === "CUSTOM" ? "Your bespoke outfit has entered production, follow every stage from your dashboard." : newStatus === "CONFIRMED" ? "Your outfit is now being prepared for delivery." : balance <= 0 ? "Order fully settled. Thank you!" : "Balance remains " + balance.toLocaleString() + " naira."}`,
          type: "SUCCESS",
          link: "/account",
        },
      });
    }
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
