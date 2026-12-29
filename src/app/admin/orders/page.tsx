import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { shortBranch, formatNaira, formatDate, ORDER_STATUS_META, PAYMENT_STATUS_META, cx } from "@/lib/utils";
import { StatusPill, EmptyState } from "@/components/ui";
import QuickConfirmPayment from "./QuickConfirm";
import { ShoppingBag, Plus } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Orders & Sales" };

const STATUS_FILTERS = ["ALL", "PENDING", "CONFIRMED", "IN_PRODUCTION", "QUALITY_CHECK", "READY", "DELIVERED", "CANCELLED"];

export default async function AdminOrders({ searchParams }: { searchParams: Promise<{ status?: string; type?: string; balance?: string; channel?: string }> }) {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "orders")) return <EmptyState title="Access restricted" />;

  const { status = "ALL", type = "ALL", balance = "ALL", channel = "ALL" } = await searchParams;
  const where: Record<string, unknown> = {};
  if (status !== "ALL") where.status = status;
  if (type !== "ALL") where.type = type;
  if (channel !== "ALL") where.channel = channel;

  const all = await db.order.findMany({ where, orderBy: { createdAt: "desc" }, include: { customer: true, branch: true, payments: true } });
  const orders = balance === "outstanding"
    ? all.filter((o) => o.total - o.amountPaid > 0 && !["CANCELLED"].includes(o.status))
    : all;

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Sales Pipeline</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Orders & <span className="gold-text">Sales</span></h1>
        </div>
        <div className="flex items-center gap-3">
          <p className="text-sm text-white/45">{orders.length} order(s) shown</p>
          <Link href="/admin/orders/new" className="btn-gold btn-sm inline-flex items-center gap-1.5">
            <Plus size={14} /> New Walk-In Order
          </Link>
        </div>
      </div>

      {balance === "outstanding" && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-royal-500/40 bg-royal-500/10 px-5 py-3">
          <p className="text-sm text-royal-300">Showing only orders with an outstanding balance. These are the clients who still owe part payment.</p>
          <Link href="/admin/orders" className="text-xs font-semibold text-royal-400 hover:text-royal-300">clear filter ×</Link>
        </div>
      )}

      {channel === "ONLINE" && (
        <div className="mt-4 flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-5 py-3">
          <p className="text-sm text-gold-300">Website orders only. Every order a customer places on the public site lands here automatically for monitoring and processing.</p>
          <Link href="/admin/orders" className="text-xs font-semibold text-gold-400 hover:text-gold-300">clear filter ×</Link>
        </div>
      )}

      <div className="mt-5 flex flex-wrap gap-2">
        {STATUS_FILTERS.map((s) => (
          <Link key={s} href={`/admin/orders?status=${s}&type=${type}&channel=${channel}`}
            className={cx("badge border", status === s ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55 hover:border-gold-500/40")}>
            {s.replace("_", " ")}
          </Link>
        ))}
        <span className="mx-1 w-px bg-white/10" />
        {["ALL", "CUSTOM", "READY_MADE"].map((t) => (
          <Link key={t} href={`/admin/orders?status=${status}&type=${t}&channel=${channel}`}
            className={cx("badge border", type === t ? "border-royal-500 bg-royal-500/15 text-royal-400" : "border-white/10 bg-ink-800 text-white/55 hover:border-royal-500/40")}>
            {t.replace("_", "-")}
          </Link>
        ))}
        <span className="mx-1 w-px bg-white/10" />
        {["ALL", "ONLINE", "WALKIN"].map((c) => (
          <Link key={c} href={`/admin/orders?status=${status}&type=${type}&channel=${c}`}
            className={cx("badge border", channel === c ? "border-emerald-500 bg-emerald-500/15 text-emerald-300" : "border-white/10 bg-ink-800 text-white/55 hover:border-emerald-500/40")}>
            {c === "WALKIN" ? "WALK-IN" : c === "ONLINE" ? "WEBSITE" : "ALL CHANNELS"}
          </Link>
        ))}
      </div>

      {orders.length === 0 ? (
        <div className="mt-8"><EmptyState icon={<ShoppingBag size={26} />} title="No orders in this view" /></div>
      ) : (
        <div className="card mt-6 overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="table-lux">
              <thead>
                <tr><th>Order</th><th>Type</th><th>Customer</th><th>Branch</th><th>Status</th><th>Payment</th><th>Balance</th><th>Total</th><th>Delivery</th></tr>
              </thead>
              <tbody>
                {orders.map((o) => {
                  const balance = Math.max(0, o.total - o.amountPaid);
                  const pendingPayment = o.payments.find((p) => p.status === "PENDING");
                  const canConfirm = ["ACCOUNTANT", "MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER"].includes(user.role);
                  return (
                    <tr key={o.id}>
                      <td>
                        <Link href={`/admin/orders/${o.id}`} className="font-mono text-gold-400 hover:text-gold-300">{o.orderNo}</Link>
                        {pendingPayment && canConfirm && (
                          <QuickConfirmPayment paymentId={pendingPayment.id} amount={pendingPayment.amount} orderNo={o.orderNo} />
                        )}
                        {pendingPayment && !canConfirm && <span className="ml-2 badge bg-royal-500/15 text-royal-400">under review</span>}
                        {o.priority === "EXPRESS" && <span className="ml-1.5 badge bg-gold-500/15 text-gold-300">express</span>}
                        {o.channel === "ONLINE" && <span className="ml-1.5 badge border border-emerald-500/40 bg-emerald-500/15 text-emerald-300">website</span>}
                      </td>
                      <td className="text-white/60">{o.type === "CUSTOM" ? "Bespoke" : "Ready-made"}</td>
                      <td>{o.customer.name}</td>
                      <td className="text-white/55">{o.branch&& shortBranch(o.branch?.name)}</td>
                      <td><StatusPill meta={ORDER_STATUS_META[o.status]} /></td>
                      <td><StatusPill meta={PAYMENT_STATUS_META[o.paymentStatus]} /></td>
                      <td className={balance > 0 ? "text-royal-400" : "text-gold-300"}>{balance > 0 ? formatNaira(balance) : "Settled"}</td>
                      <td className="font-semibold">{formatNaira(o.total)}</td>
                      <td className="text-white/45">{formatDate(o.deliveryDate)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
