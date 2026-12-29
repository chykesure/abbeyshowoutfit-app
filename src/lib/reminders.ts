// Delivery reminder engine, shared by the reminders page and API routes.
// The house never wants a customer disappointed: production gets told ahead
// of every delivery date so someone always calls or WhatsApps the customer.

import { db } from "@/lib/db";

export type ReminderLogDTO = {
  id: string;
  kind: string;
  channel: string;
  note: string | null;
  createdAt: string;
};

export type ReminderOrderDTO = {
  id: string;
  orderNo: string;
  status: string;
  priority: string;
  deliveryDate: string;
  daysLeft: number;
  urgency: "OVERDUE" | "TODAY" | "FINAL" | "FIRST";
  customerName: string;
  customerPhone: string;
  item: string;
  logs: ReminderLogDTO[];
  waLink: string;
  prefilled: string;
};

export async function ensureReminderSettings() {
  let s = await db.reminderSettings.findFirst();
  if (!s) s = await db.reminderSettings.create({ data: {} });
  return s;
}

/** Normalise a Nigerian phone number into wa.me international digits */
export function waDigits(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  if (digits.startsWith("234")) return digits;
  if (digits.startsWith("0")) return "234" + digits.slice(1);
  return "234" + digits;
}

export function fillTemplate(
  template: string,
  vars: { customer: string; item: string; orderNo: string; date: string }
): string {
  return template
    .replaceAll("{customer}", vars.customer)
    .replaceAll("{item}", vars.item)
    .replaceAll("{orderNo}", vars.orderNo)
    .replaceAll("{date}", vars.date);
}

function startOfToday(): Date {
  const n = new Date();
  return new Date(n.getFullYear(), n.getMonth(), n.getDate());
}

/** Load every undelivered order with a delivery date, classified by urgency,
 *  and raise FIRST/FINAL in-app notifications for those entering the window. */
export async function getReminderData() {
  const settings = await ensureReminderSettings();
  const today = startOfToday();

  const orders = await db.order.findMany({
    where: { deliveryDate: { not: null }, status: { notIn: ["DELIVERED", "CANCELLED"] } },
    include: {
      customer: { select: { name: true, phone: true, whatsapp: true } },
      items: { select: { name: true, quantity: true } },
      reminders: { orderBy: { createdAt: "desc" } },
    },
    orderBy: { deliveryDate: "asc" },
  });

  const rows: ReminderOrderDTO[] = orders.map((o) => {
    const dd = o.deliveryDate as Date;
    const daysLeft = Math.ceil((new Date(dd.getFullYear(), dd.getMonth(), dd.getDate()).getTime() - today.getTime()) / 86400000);
    const urgency: ReminderOrderDTO["urgency"] =
      daysLeft < 0 ? "OVERDUE" : daysLeft === 0 ? "TODAY" : daysLeft <= settings.finalReminderDays ? "FINAL" : "FIRST";
    const item = o.items[0]
      ? `${o.items[0].name}${o.items[0].quantity > 1 ? ` ×${o.items[0].quantity}` : ""}`
      : (o.clothingType ?? "Custom outfit");
    const prefilled = fillTemplate(settings.messageTemplate, {
      customer: o.customer.name.split(" ")[0],
      item,
      orderNo: o.orderNo,
      date: dd.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" }),
    });
    const digits = waDigits(o.customer.whatsapp || o.customer.phone || "");
    return {
      id: o.id,
      orderNo: o.orderNo,
      status: o.status,
      priority: o.priority,
      deliveryDate: dd.toISOString(),
      daysLeft,
      urgency,
      customerName: o.customer.name,
      customerPhone: o.customer.whatsapp || o.customer.phone || "",
      item,
      logs: o.reminders.map((r) => ({
        id: r.id, kind: r.kind, channel: r.channel, note: r.note, createdAt: r.createdAt.toISOString(),
      })),
      waLink: `https://wa.me/${digits}?text=${encodeURIComponent(prefilled)}`,
      prefilled,
    };
  });

  const needsAttention = rows.filter((r) => r.urgency === "OVERDUE" || r.urgency === "TODAY" || r.urgency === "FINAL");
  const inFirstWindow = rows.filter((r) => r.urgency === "FIRST");
  const horizon = rows.filter((r) => r.daysLeft > settings.firstReminderDays).slice(0, 15);

  // auto-raise notifications for the team (deduped per order + kind)
  if (settings.autoNotify && settings.notifyRoles.trim()) {
    for (const r of [...needsAttention, ...inFirstWindow]) {
      const kind = r.urgency === "FIRST" ? "FIRST" : "FINAL";
      if (r.logs.some((l) => l.kind === kind)) continue;
      await db.reminderLog.create({
        data: { orderId: r.id, kind, channel: "INTERNAL", note: "Alert raised automatically by the reminder engine" },
      });
      const due =
        r.daysLeft < 0 ? "is OVERDUE" : r.daysLeft === 0 ? "is due TODAY" : `is due in ${r.daysLeft} day(s)`;
      await db.notification.create({
        data: {
          role: settings.notifyRoles,
          title: kind === "FINAL" ? "Final call: delivery due now" : "Delivery reminder window",
          message:
            kind === "FINAL"
              ? `${r.orderNo} for ${r.customerName} ${due}. Reach the customer today so the outfit arrives as promised.`
              : `${r.orderNo} for ${r.customerName} ${due}. Confirm availability with the customer ahead of time.`,
          type: kind === "FINAL" ? "WARNING" : "INFO",
          link: "/admin/production/reminders",
        },
      });
      r.logs.unshift({ id: "auto", kind, channel: "INTERNAL", note: "Alert raised automatically by the reminder engine", createdAt: new Date().toISOString() });
    }
  }

  return { settings, needsAttention, inFirstWindow, horizon };
}
