import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { canAccess } from "@/lib/permissions";
import { shortBranch, formatNaira, formatDate, ORDER_STATUS_META, PAYMENT_STATUS_META, timeAgo, cx } from "@/lib/utils";
import { StatusPill, StatCard, EmptyState } from "@/components/ui";
import { RevenueTrend, BranchBar, StatusPie } from "./Charts";
import TailorBench from "./TailorBench";
import {
  Banknote, Receipt, Package, Users, TrendingUp, Wallet, AlertTriangle, ShoppingBag, Clock, Inbox,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Executive Dashboard" };

export default async function AdminDashboard() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "dashboard")) {
    return <EmptyState title="Access restricted" hint="Your role does not include the Executive Dashboard. Use the sidebar to reach your modules." />;
  }

  // role-tailored dashboards: tailors get a private work bench, not the empire view
  if (user.role === "TAILOR") return <TailorBench userId={user.id} name={user.name} />;

  const [orders, expenses, products, fabrics, customersCount, staffCount, pendingPayments, contactMessages] = await Promise.all([
    db.order.findMany({ include: { customer: true, branch: true, items: true } }),
    db.expense.findMany(),
    db.product.findMany({ where: { active: true } }),
    db.fabric.findMany(),
    db.customer.count(),
    db.user.count({ where: { role: { not: "CUSTOMER" }, active: true } }),
    db.payment.findMany({ where: { status: "PENDING" }, include: { order: { include: { customer: true } } } }),
    db.contactMessage.findMany({ orderBy: { createdAt: "desc" } }),
  ]);

  const unhandledMessages = contactMessages.filter((m) => !m.handled);

  const live = orders.filter((o) => o.status !== "CANCELLED");
  const revenue = live.reduce((s, o) => s + o.amountPaid, 0);
  const totalExpenses = expenses.reduce((s, e) => s + e.amount, 0);
  const outstanding = live.reduce((s, o) => s + Math.max(0, o.total - o.amountPaid), 0);
  const inventoryValue = products.reduce((s, p) => s + p.price * p.stock, 0) + fabrics.reduce((s, f) => s + f.unitPrice * f.quantity, 0);
  const activeOrders = orders.filter((o) => ["CONFIRMED", "IN_PRODUCTION", "QUALITY_CHECK", "READY"].includes(o.status)).length;
  const pendingCount = orders.filter((o) => o.status === "PENDING").length;
  const delayed = orders.filter((o) => o.deliveryDate && o.deliveryDate < new Date() && !["DELIVERED", "CANCELLED"].includes(o.status));

  // 30-day revenue trend
  const days: Array<{ day: string; revenue: number; orders: number }> = [];
  for (let i = 29; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = d.toISOString().slice(0, 10);
    const dayOrders = live.filter((o) => new Date(o.createdAt).toISOString().slice(0, 10) === key);
    days.push({
      day: d.toLocaleDateString("en-GB", { day: "numeric", month: "short" }),
      revenue: dayOrders.reduce((s, o) => s + o.amountPaid, 0),
      orders: dayOrders.length,
    });
  }

  // branch comparison
  const branches = await db.branch.findMany({ include: { orders: true } });
  const branchData = branches.map((b) => ({
    branch: shortBranch(b.name),
    revenue: b.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.amountPaid, 0),
    orders: b.orders.length,
  }));

  // status distribution
  const statusData = ["DELIVERED", "READY", "IN_PRODUCTION", "QUALITY_CHECK", "CONFIRMED", "PENDING", "CANCELLED"].map((s) => ({
    name: s, value: orders.filter((o) => o.status === s).length,
  })).filter((d) => d.value > 0);

  // top products by revenue (from items)
  const productRevenue = new Map<string, { name: string; revenue: number; qty: number }>();
  for (const o of live) {
    for (const item of o.items) {
      const key = item.productId ?? item.name;
      const prev = productRevenue.get(key) ?? { name: item.name, revenue: 0, qty: 0 };
      prev.revenue += item.unitPrice * item.quantity;
      prev.qty += item.quantity;
      productRevenue.set(key, prev);
    }
  }
  const topProducts = [...productRevenue.values()].sort((a, b) => b.revenue - a.revenue).slice(0, 5);
  const recentOrders = [...orders].sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()).slice(0, 7);
  const lowStock = fabrics.filter((f) => f.quantity <= f.reorderLevel);

  // website orders needing first action (new, unpaid, pending confirmation)
  const onlineNew = live.filter((o) => o.channel === "ONLINE" && o.status === "PENDING").sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  const onlineAll = live.filter((o) => o.channel === "ONLINE");

  const monthRevenue = days.slice(-30).reduce((s, d) => s + d.revenue, 0);
  const wow = days.slice(-7).reduce((s, d) => s + d.revenue, 0);
  const wowPrev = days.slice(-14, -7).reduce((s, d) => s + d.revenue, 0);
  const wowDelta = wowPrev > 0 ? Math.round(((wow - wowPrev) / wowPrev) * 100) : null;

  return (
    <div>
      {/* header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Abbeyshowoutfit · Command Centre</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Executive <span className="gold-text">Dashboard</span></h1>
        </div>
        <p className="text-xs text-white/45">Welcome, {user.name} · {new Date().toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      </div>

      {/* KPI row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Revenue Collected" value={formatNaira(revenue)} sub={wowDelta !== null ? `${wowDelta >= 0 ? "+" : ""}${wowDelta}% vs last week` : "Last 7 days"} accent="#D4A017" icon={<Banknote size={18} />} href="/admin/reports" />
        <StatCard label="Expenses (all time)" value={formatNaira(totalExpenses)} sub={`Net position: ${formatNaira(revenue - totalExpenses)}`} accent="#C8102E" icon={<Receipt size={18} />} href="/admin/expenses" />
        <StatCard label="Outstanding From Clients" value={formatNaira(outstanding)} sub={`${pendingPayments.length} transfer(s) awaiting confirmation`} accent="#E74C3C" icon={<Wallet size={18} />} href="/admin/orders?balance=outstanding" />
        <StatCard label="Inventory Value" value={formatNaira(inventoryValue)} sub={`${products.length} products · ${fabrics.length} fabric lines`} accent="#27AE60" icon={<Package size={18} />} href="/admin/inventory" />
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Active Orders" value={String(activeOrders)} sub={`${pendingCount} pending confirmation`} accent="#4A90D9" icon={<ShoppingBag size={18} />} href="/admin/orders" />
        <StatCard label="Customers" value={String(customersCount)} sub="Registered client profiles" accent="#8E44AD" icon={<Users size={18} />} href="/admin/customers" />
        <StatCard label="Staff Strength" value={String(staffCount)} sub="Across 2 branches" accent="#16A085" icon={<Users size={18} />} href="/admin/staff" />
        <StatCard label="Delayed Deliveries" value={String(delayed.length)} sub={delayed.length > 0 ? "Needs attention today" : "All on schedule"} accent={delayed.length > 0 ? "#E74C3C" : "#27AE60"} icon={<Clock size={18} />} href="/admin/production/reminders" />
      </div>

      {/* charts */}
      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="font-serif text-lg font-bold text-ivory">Revenue Trend, Last 30 Days</h2>
              <p className="text-xs text-white/45">Payments collected across all branches · total {formatNaira(monthRevenue)}</p>
            </div>
            <TrendingUp size={18} className="text-gold-400" />
          </div>
          <div className="mt-4"><RevenueTrend data={days} /></div>
        </div>
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">Order Status Mix</h2>
          <div className="mt-2"><StatusPie data={statusData} /></div>
        </div>
      </div>

      <div className="mt-5 grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h2 className="font-serif text-lg font-bold text-ivory">Branch Performance</h2>
          <div className="mt-4"><BranchBar data={branchData} /></div>
        </div>
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">Top Products By Revenue</h2>
          <div className="mt-4 space-y-3.5">
            {topProducts.map((p, i) => (
              <div key={p.name} className="flex items-center gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/10 font-serif text-xs font-bold text-gold-300">{i + 1}</span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm text-ivory/85">{p.name}</p>
                  <p className="text-[11px] text-white/40">{p.qty} unit(s) sold</p>
                </div>
                <span className="shrink-0 font-semibold text-gold-400">{formatNaira(p.revenue)}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* alerts */}
      <div className="mt-5 grid gap-5 lg:grid-cols-2">
        <div className="card border-royal-500/30 p-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><AlertTriangle size={17} className="text-royal-400" /> Bank Transfers To Confirm</h2>
          <div className="mt-4 space-y-3">
            {pendingPayments.length === 0 ? <p className="text-sm text-white/40">No pending confirmations. The ledger is clean.</p> : pendingPayments.slice(0, 4).map((p) => (
              <Link key={p.id} href={`/admin/orders/${p.orderId}`} className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-4 py-3 transition hover:border-gold-500/40">
                <div>
                  <p className="font-mono text-sm text-gold-400">{p.order.orderNo}</p>
                  <p className="text-xs text-white/45">{p.order.customer.name} · {timeAgo(p.createdAt)}</p>
                </div>
                <span className="font-semibold text-ivory">{formatNaira(p.amount)}</span>
              </Link>
            ))}
          </div>
        </div>
        <div className="card p-5">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Package size={17} className="text-gold-400" /> Low Stock, Fabrics</h2>
          <div className="mt-4 space-y-3">
            {lowStock.length === 0 ? <p className="text-sm text-white/40">All fabric lines above reorder level.</p> : lowStock.slice(0, 4).map((f) => (
              <Link key={f.id} href="/admin/inventory" className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-4 py-3 transition hover:border-gold-500/40">
                <div>
                  <p className="text-sm text-ivory/85">{f.name}</p>
                  <p className="text-xs text-white/45">{f.color} · reorder at {f.reorderLevel} {f.unit}</p>
                </div>
                <span className={cx("badge", f.quantity <= f.reorderLevel * 0.5 ? "bg-royal-500/15 text-royal-400" : "bg-gold-500/15 text-gold-300")}>{f.quantity} {f.unit} left</span>
              </Link>
            ))}
          </div>
        </div>
      </div>

      {/* website orders strip */}
      <div className="mt-5 card border-emerald-500/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><ShoppingBag size={17} className="text-emerald-400" /> Website Orders To Process</h2>
            <p className="mt-1 text-xs text-white/45">Every order a customer places on the public website lands here instantly · {onlineAll.length} online order(s) all-time, {onlineNew.length} awaiting confirmation</p>
          </div>
          <Link href="/admin/orders?channel=ONLINE" className="text-xs font-semibold text-emerald-400 hover:text-emerald-300">Open website orders →</Link>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
          {onlineNew.length === 0 ? <p className="text-sm text-white/40">No website orders waiting. All confirmed and moving through production.</p> : onlineNew.slice(0, 4).map((o) => (
            <Link key={o.id} href={`/admin/orders/${o.id}`} className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-4 py-3 transition hover:border-emerald-500/40">
              <div>
                <p className="font-mono text-sm text-gold-400">{o.orderNo}</p>
                <p className="text-xs text-white/45">{o.customer.name} · {timeAgo(o.createdAt)}</p>
              </div>
              <span className="badge bg-emerald-500/15 text-emerald-300">{formatNaira(o.total)}</span>
            </Link>
          ))}
        </div>
      </div>

      {/* website messages strip — customer enquiries from the public contact form */}
      <div className="mt-5 card border-gold-500/30 p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Inbox size={17} className="text-gold-400" /> Website Messages</h2>
            <p className="mt-1 text-xs text-white/45">Enquiries customers send from the website contact page · {unhandledMessages.length} awaiting a reply</p>
          </div>
          <Link href="/admin/messages" className="text-xs font-semibold text-gold-400 hover:text-gold-300">Open messages →</Link>
        </div>
        <div className="mt-4 grid gap-3 md:grid-cols-2">
          {unhandledMessages.length === 0 ? <p className="text-sm text-white/40">No open enquiries. Every customer message has been answered.</p> : unhandledMessages.slice(0, 4).map((m) => (
            <Link key={m.id} href="/admin/messages" className="rounded-lg border border-white/10 bg-ink-800 px-4 py-3 transition hover:border-gold-500/40">
              <div className="flex items-center justify-between gap-3">
                <p className="truncate text-sm font-medium text-ivory/85">{m.name}</p>
                <span className="shrink-0 text-xs text-white/35">{timeAgo(m.createdAt)}</span>
              </div>
              <p className="mt-0.5 truncate text-xs text-white/45">{m.subject || "Website enquiry"} · {m.message.slice(0, 60)}{m.message.length > 60 ? "…" : ""}</p>
            </Link>
          ))}
        </div>
      </div>

      {/* recent orders */}
      <div className="card mt-5 overflow-hidden p-0">
        <div className="flex items-center justify-between p-5 pb-3">
          <h2 className="font-serif text-lg font-bold text-ivory">Latest Orders</h2>
          <Link href="/admin/orders" className="text-xs font-semibold text-gold-400 hover:text-gold-300">View all →</Link>
        </div>
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead>
              <tr>
                <th>Order</th><th>Customer</th><th>Branch</th><th>Status</th><th>Payment</th><th>Total</th><th>Placed</th>
              </tr>
            </thead>
            <tbody>
              {recentOrders.map((o) => (
                <tr key={o.id}>
                  <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-gold-400 hover:text-gold-300">{o.orderNo}</Link>{o.channel === "ONLINE" && <span className="ml-2 badge border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">website</span>}</td>
                  <td>{o.customer.name}</td>
                  <td className="text-white/60">{o.branch&& shortBranch(o.branch?.name)}</td>
                  <td><StatusPill meta={ORDER_STATUS_META[o.status]} /></td>
                  <td><StatusPill meta={PAYMENT_STATUS_META[o.paymentStatus]} /></td>
                  <td className="font-semibold">{formatNaira(o.total)}</td>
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
