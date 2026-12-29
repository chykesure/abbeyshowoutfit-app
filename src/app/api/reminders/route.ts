import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { getReminderData } from "@/lib/reminders";

// Delivery reminders for the production team
export async function GET() {
  try {
    await requireModule("production");
    const data = await getReminderData();
    return Response.json(data);
  } catch (err) {
    return apiError(err);
  }
}

// Record that a staff member actually reached the customer
export async function POST(req: Request) {
  try {
    const user = await requireModule("production");
    const body = await req.json();
    const { orderId, kind, channel, note } = body;
    if (!orderId) throw new AuthError("Missing orderId", 400);
    const order = await db.order.findUnique({
      where: { id: orderId },
      include: { customer: { select: { name: true } } },
    });
    if (!order) throw new AuthError("Order not found", 404);

    const chan = ["WHATSAPP", "CALL", "INTERNAL"].includes(channel) ? channel : "WHATSAPP";
    await db.reminderLog.create({
      data: {
        orderId,
        kind: ["FIRST", "FINAL", "MANUAL"].includes(kind) ? kind : "MANUAL",
        channel: chan,
        note: note || null,
        createdById: user.id,
      },
    });
    await db.notification.create({
      data: {
        role: "PRODUCTION_MANAGER,BRANCH_MANAGER,MANAGING_DIRECTOR,GENERAL_MANAGER",
        title: "Customer contacted",
        message: `${user.name} reminded ${order.customer.name} about ${order.orderNo} via ${chan.toLowerCase()}.`,
        type: "SUCCESS",
        link: "/admin/production/reminders",
      },
    });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
