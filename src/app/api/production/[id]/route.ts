import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { PRODUCTION_STAGES } from "@/lib/utils";
import { notifyOrderCustomer, notifyRoles, stageMessage } from "@/lib/notify";

// Production task mutations, stage advance, tailor assignment, status updates
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireModule("production");
    const { id } = await params;
    const body = await req.json();
    const task = await db.productionTask.findUnique({ where: { id }, include: { order: true } });
    if (!task) throw new AuthError("Task not found", 404);

    // Tailors can only update their own tasks' status/notes
    if (user.role === "TAILOR") {
      if (task.tailorId !== user.id) throw new AuthError("This job is not assigned to you", 403);
      const data: Record<string, unknown> = {};
      if (body.status) data.status = body.status;
      if (body.notes !== undefined) data.notes = body.notes;
      if (body.status === "COMPLETED") data.completedAt = new Date();
      const updated = await db.productionTask.update({ where: { id }, data });
      return Response.json({ ok: true, task: updated });
    }

    if (body.action === "advance") {
      const idx = PRODUCTION_STAGES.indexOf(task.stage as (typeof PRODUCTION_STAGES)[number]);
      const nextStage = PRODUCTION_STAGES[Math.min(idx + 1, PRODUCTION_STAGES.length - 1)];
      await db.productionTask.update({ where: { id }, data: { status: "COMPLETED", completedAt: new Date() } });
      const next = await db.productionTask.create({
        data: {
          orderId: task.orderId, stage: nextStage, status: "IN_PROGRESS",
          tailorId: task.tailorId, assignedById: user.id,
          deadline: task.deadline, startedAt: new Date(),
          notes: `Advanced from ${task.stage} by ${user.name}`,
        },
      });
      const orderStatus = nextStage === "QUALITY_CHECK" ? "QUALITY_CHECK" : nextStage === "READY" ? "READY" : "IN_PRODUCTION";
      const updatedOrder = await db.order.update({ where: { id: task.orderId }, data: { status: orderStatus } });

      // the customer sees progress automatically: in-app notification on every stage
      await notifyOrderCustomer(task.orderId, {
        title: nextStage === "READY" ? `Your outfit is ready, ${task.order.orderNo}` : `Progress update, ${task.order.orderNo}`,
        message: stageMessage(task.order.orderNo, nextStage, task.order.clothingType),
        type: nextStage === "READY" ? "SUCCESS" : "INFO",
        link: nextStage === "READY" ? "/account/orders" : "/track",
      });
      if (nextStage === "READY") {
        await notifyRoles("BRANCH_MANAGER,SALES_OFFICER", {
          title: `Ready for pickup/dispatch: ${task.order.orderNo}`,
          message: `${task.order.orderNo} passed production at 100%. Arrange pickup or dispatch with the customer.`,
          type: "SUCCESS",
          link: `/admin/orders/${task.orderId}`,
        });
      }
      void updatedOrder;
      return Response.json({ ok: true, task: next });
    }

    const data: Record<string, unknown> = {};
    if (body.stage && PRODUCTION_STAGES.includes(body.stage)) data.stage = body.stage;
    if (body.status) {
      data.status = body.status;
      if (body.status === "COMPLETED") data.completedAt = new Date();
      if (body.status === "IN_PROGRESS" && !task.startedAt) data.startedAt = new Date();
    }
    if (body.tailorId !== undefined) data.tailorId = body.tailorId || null;
    if (body.notes !== undefined) data.notes = body.notes;
    if (body.deadline) data.deadline = new Date(body.deadline);

    const updated = await db.productionTask.update({ where: { id }, data });

    // notify tailor on assignment
    if (body.tailorId && body.tailorId !== task.tailorId) {
      await db.notification.create({
        data: {
          userId: body.tailorId,
          title: "New production job assigned",
          message: `${task.order.orderNo}, ${task.order.clothingType ?? "outfit"} is now yours. Deadline: ${task.deadline ? new Date(task.deadline).toDateString() : "see order"}.`,
          type: "INFO",
          link: "/admin/production",
        },
      });
    }
    return Response.json({ ok: true, task: updated });
  } catch (err) {
    return apiError(err);
  }
}
