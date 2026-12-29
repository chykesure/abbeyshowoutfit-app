import { db } from "@/lib/db";
import { getSessionUser, canAccess, CUSTOM_DATE_RANGE_ROLES } from "@/lib/auth";
import { shortBranch, formatNaira, formatDate, cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import Link from "next/link";
import { Download, BarChart3 } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Reports & Revenue Insights" };

const PERIODS = ["TODAY", "THIS_WEEK", "THIS_MONTH", "THIS_QUARTER", "ALL"] as const;

export default async function AdminReports({ searchParams }: { searchParams: Promise<{ period?: string }> }) {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "reports")) return <EmptyState title="Access restricted" />;

  const { period = "THIS_MONTH" } = await searchParams;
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
    where: { createdAt: { gte: start }, status: { not: "CANCELLED" } },
    include: { items: true, customer: true, branch: true, payments: true },
    orderBy: { createdAt: "desc" },
  });
  const expenses = await db.expense.findMany({ where: { date: { gte: start } } });

  const collected = orders.reduce((s, o) => s + o.amountPaid, 0);
  const billed = orders.reduce((s, o) => s + o.total, 0);
  const expenseTotal = expenses.reduce((s, e) => s + e.amount, 0);
  const cash = orders.reduce((s, o) => s + o.payments.filter((p) => p.status === "CONFIRMED" && p.method === "CASH").reduce((x, p) => x + p.amount, 0), 0);
  const transfer = orders.reduce((s, o) => s + o.payments.filter((p) => p.status === "CONFIRMED" && p.method === "BANK_TRANSFER").reduce((x, p) => x + p.amount, 0), 0);
  const pos = orders.reduce((s, o) => s + o.payments.filter((p) => p.status === "CONFIRMED" && p.method === "POS").reduce((x, p) => x + p.amount, 0), 0);

  const byBranch = new Map<string, number>();
  for (const o of orders) byBranch.set(o.branch?.name ?? "HQ", (byBranch.get(o.branch?.name ?? "HQ") ?? 0) + o.amountPaid);
  const byType = { CUSTOM: orders.filter((o) => o.type === "CUSTOM").reduce((s, o) => s + o.amountPaid, 0), READY_MADE: orders.filter((o) => o.type === "READY_MADE").reduce((s, o) => s + o.amountPaid, 0) };

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Insights</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Reports & <span className="gold-text">Revenue</span></h1>
        </div>
        <Link href={`/api/reports/export?period=${period}`} className="btn-gold btn-sm"><Download size={13} /> Export CSV</Link>
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Link key={p} href={`/admin/reports?period=${p}`}
            className={cx("badge border", period === p ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55 hover:border-gold-500/40")}>
            {p.replace("_", " ").toLowerCase()}
          </Link>
        ))}
        {!CUSTOM_DATE_RANGE_ROLES.includes(user.role) && (
          <span className="badge border border-white/10 text-white/35">Custom ranges: MD & GM only</span>
        )}
      </div>

      {/* KPIs */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[
          ["Revenue Collected", formatNaira(collected), "#D4A017"],
          ["Total Billed", formatNaira(billed), "#4A90D9"],
          ["Expenses", formatNaira(expenseTotal), "#C8102E"],
          ["Gross Margin", formatNaira(collected - expenseTotal), collected - expenseTotal >= 0 ? "#27AE60" : "#E74C3C"],
        ].map(([l, v, c]) => (
          <div key={l} className="card relative overflow-hidden p-5">
            <div className="absolute left-0 top-0 h-full w-1" style={{ background: c }} />
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-2 font-serif text-2xl font-bold text-ivory">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        {/* payment modes */}
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">Payment Modes</h2>
          <div className="mt-4 space-y-3 text-sm">
            {[["Cash", cash], ["Bank Transfer", transfer], ["POS", pos]].map(([m, v]) => (
              <div key={String(m)}>
                <div className="flex justify-between"><span className="text-white/55">{m}</span><span className="font-semibold text-ivory">{formatNaira(Number(v))}</span></div>
                <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-ink-700">
                  <div className="h-full rounded-full bg-gradient-to-r from-gold-600 to-gold-300" style={{ width: `${collected > 0 ? Math.round((Number(v) / collected) * 100) : 0}%` }} />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* by branch */}
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">By Branch</h2>
          <div className="mt-4 space-y-2.5 text-sm">
            {[...byBranch.entries()].map(([b, v]) => (
              <div key={b} className="flex justify-between"><span className="text-white/55">{b}</span><span className="font-semibold text-gold-400">{formatNaira(v)}</span></div>
            ))}
          </div>
        </div>

        {/* by type */}
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">By Order Type</h2>
          <div className="mt-4 space-y-3 text-sm">
            <div className="flex justify-between"><span className="text-white/55">Bespoke tailoring</span><span className="font-semibold text-gold-400">{formatNaira(byType.CUSTOM)}</span></div>
            <div className="flex justify-between"><span className="text-white/55">Ready-made</span><span className="font-semibold text-gold-400">{formatNaira(byType.READY_MADE)}</span></div>
            <div className="flex justify-between border-t border-white/10 pt-3"><span className="text-white/55">Orders in period</span><span className="font-semibold text-ivory">{orders.length}</span></div>
          </div>
        </div>
      </div>

      {/* transactions table */}
      <h2 className="mt-8 flex items-center gap-2 font-serif text-xl font-bold text-ivory"><BarChart3 size={18} className="text-gold-400" /> Transactions ({orders.length})</h2>
      <div className="card mt-4 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Order</th><th>Customer</th><th>Type</th><th>Branch</th><th>Total</th><th>Collected</th><th>Date</th></tr></thead>
            <tbody>
              {orders.slice(0, 50).map((o) => (
                <tr key={o.id}>
                  <td className="font-mono text-gold-400">{o.orderNo}</td>
                  <td>{o.customer.name}</td>
                  <td className="text-white/55">{o.type === "CUSTOM" ? "Bespoke" : "Ready"}</td>
                  <td className="text-white/50">{o.branch&& shortBranch(o.branch?.name)}</td>
                  <td className="font-semibold">{formatNaira(o.total)}</td>
                  <td className="text-gold-300">{formatNaira(o.amountPaid)}</td>
                  <td className="text-white/45">{formatDate(o.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
