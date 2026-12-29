// Notification fan-out helpers.
// Staff notifications broadcast to comma-separated roles; customer notifications
// are bound to the customer's linked user account (userId) so they appear in the
// customer portal and badge counts.
import { db } from "./db";
import { COMPANY, STAGE_META } from "./utils";

export type NotifyInput = {
  title: string;
  message: string;
  type?: "INFO" | "SUCCESS" | "WARNING" | "DANGER";
  link?: string;
};

export async function notifyRoles(roles: string, input: NotifyInput) {
  await db.notification.create({
    data: { role: roles, title: input.title, message: input.message, type: input.type ?? "INFO", link: input.link },
  });
}

/** Notify the customer who owns an order (portal + notification centre). */
export async function notifyOrderCustomer(orderId: string, input: NotifyInput) {
  const order = await db.order.findUnique({ where: { id: orderId }, select: { customerId: true } });
  if (!order) return;
  const customer = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true } });
  if (!customer?.userId) return; // guest checkout without a portal account — nothing to push in-app
  await db.notification.create({
    data: {
      userId: customer.userId,
      title: input.title,
      message: input.message,
      type: input.type ?? "INFO",
      link: input.link ?? "/account",
    },
  });
}

/** WhatsApp deep-link a staff member can tap to send the customer the update. */
export function whatsappLink(phone: string | null | undefined, text: string): string {
  const digits = (phone ?? "").replace(/\D/g, "");
  const intl = digits.startsWith("0") ? `234${digits.slice(1)}` : digits;
  return `https://wa.me/${intl}?text=${encodeURIComponent(text)}`;
}

/** Human stage label for messages: QUALITY_CHECK -> "Quality Check" */
export function stageLabel(stage: string): string {
  return STAGE_META[stage]?.label ?? stage;
}

export const TRACK_URL = `${"https://abbeyshowoutfit.com"}/track`;

/** Standard "your outfit moved forward" copy for the customer. */
export function stageMessage(orderNo: string, stage: string, clothingType?: string | null): string {
  const item = clothingType ? ` (${clothingType})` : "";
  if (stage === "READY") {
    return `Good news! Your outfit ${orderNo}${item} is fully ready — production is at 100%. Kindly pick it up at the ${COMPANY.branches[0].name} (${COMPANY.branches[0].address}) or await dispatch. Thank you for choosing ${COMPANY.name}.`;
  }
  return `Progress update for ${orderNo}${item}: your outfit is now at the "${stageLabel(stage)}" stage. Track it live on our website (Track Order page) with your order number or phone.`;
}
