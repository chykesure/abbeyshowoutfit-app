import { db } from "@/lib/db";
import { requireStaff, apiError } from "@/lib/auth";
import { CUSTOM_DATE_RANGE_ROLES } from "@/lib/permissions";

function csvEscape(v: string | number) {
  const s = String(v);
  return /["\n,]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

// CSV export of transactions, Grox-style data export
export async function GET(req: Request) {
  try {
    const user = await requireStaff();
    const url = new URL(req.url);
    const period = url.searchParams.get("period") ?? "THIS_MONTH";
    const now = new Date();
    let start: Date;
    switch (period) {
      case "TODAY": start = new Date(now.getFullYear(), now.getMonth(), now.getDate()); break;
      case "THIS_WEEK": { const d = new Date(now); d.setDate(now.getDate() - now.getDay()); start = d; break; }
      case "THIS_QUARTER": start = new Date(now.getFullYear(), Math.floor(now.getMonth() / 3) * 3, 1); break;
      case "ALL": start = new Date(2000, 0, 1); break;
      default: start = new Date(now.getFullYear(), now.getMonth(), 1);
    }

    const orders = await db.order.findMany({
      where: { createdAt: { gte: start } },
      include: { customer: true, branch: true },
      orderBy: { createdAt: "desc" },
    });

    const rows = [
      ["Order No", "Date", "Type", "Channel", "Customer", "Branch", "Status", "Payment Status", "Total (NGN)", "Collected (NGN)", "Balance (NGN)"],
      ...orders.map((o) => [
        o.orderNo, o.createdAt.toISOString().slice(0, 10), o.type, o.channel, o.customer.name,
        o.branch?.name ?? "HQ", o.status, o.paymentStatus, o.total, o.amountPaid, Math.max(0, o.total - o.amountPaid),
      ]),
    ];
    const csv = rows.map((r) => r.map(csvEscape).join(",")).join("\n");

    return new Response(csv, {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="abbeyshowoutfit-transactions-${period.toLowerCase()}.csv"`,
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
