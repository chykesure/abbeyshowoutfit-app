import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatNaira, formatDate, ORDER_STATUS_META, PAYMENT_STATUS_META, progressFromStatus, productionProgress, STAGE_META } from "@/lib/utils";
import { StatusPill, Progress, EmptyState } from "@/components/ui";
import PaymentClaimForm from "@/components/PaymentClaimForm";
import { Landmark, PackageCheck } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AccountOrders() {
  const user = await getSessionUser();
  if (!user?.customerId) return <EmptyState title="No customer profile linked" />;

  const orders = await db.order.findMany({
    where: { customerId: user.customerId },
    orderBy: { createdAt: "desc" },
    include: { items: true, payments: { orderBy: { createdAt: "desc" } }, productionTasks: { orderBy: { createdAt: "asc" }, include: { tailor: true } }, branch: true },
  });

  if (orders.length === 0) {
    return <EmptyState title="No orders yet" hint="Shop the collection or commission a bespoke piece, your orders and their live production stages will appear here." />;
  }

  return (
    <div>
      <h1 className="font-serif text-2xl font-black text-ivory">My <span className="gold-text">Orders</span></h1>
      <div className="mt-6 space-y-5">
        {orders.map((o) => {
          const stages = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"];
          const tasks = o.productionTasks;
          const currentStage = tasks.find((t) => t.status !== "COMPLETED");
          const balance = o.total - o.amountPaid;
          const pendingPayment = o.payments.find((p) => p.status === "PENDING");
          return (
            <div key={o.id} className="card p-6">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="font-mono text-base font-bold text-gold-400">{o.orderNo}</p>
                  <p className="mt-1 text-xs text-white/45">{o.type === "CUSTOM" ? "Bespoke tailoring" : "Ready-made"} · {o.branch?.name ?? "Abbeyshowoutfit Show Room, Ilesa"} · placed {formatDate(o.createdAt)}</p>
                </div>
                <div className="flex flex-wrap items-center gap-2.5">
                  <StatusPill meta={ORDER_STATUS_META[o.status]} />
                  <StatusPill meta={PAYMENT_STATUS_META[o.paymentStatus]} />
                  {o.priority === "EXPRESS" && <span className="badge bg-royal-500/15 text-royal-400">Express</span>}
                </div>
              </div>

              <ul className="mt-4 space-y-1.5 text-sm text-white/65">
                {o.items.map((i) => (
                  <li key={i.id} className="flex justify-between gap-3 border-b border-white/5 pb-1.5 last:border-0">
                    <span>{i.name} <span className="text-white/35">×{i.quantity}{i.size ? ` · ${i.size}` : ""}{i.color ? ` · ${i.color}` : ""}</span></span>
                    <span>{formatNaira(i.unitPrice * i.quantity)}</span>
                  </li>
                ))}
              </ul>

              {tasks.length > 0 && (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-white/50">
                    <span>Production pipeline</span>
                    <span>{currentStage ? `${STAGE_META[currentStage.stage]?.label ?? currentStage.stage}${currentStage.tailor ? `, ${currentStage.tailor.name}` : ""}` : "Complete"}</span>
                  </div>
                  <Progress value={o.status === "READY" || o.status === "DELIVERED" ? 100 : productionProgress(tasks)} className="mt-2" />
                  <div className="mt-3 grid grid-cols-5 gap-1.5">
                    {stages.map((s) => {
                      const t = tasks.find((x) => x.stage === s);
                      const done = t?.status === "COMPLETED";
                      const active = t?.status === "IN_PROGRESS";
                      return (
                        <div key={s} className={`rounded-md border px-1 py-2 text-center text-[9px] font-semibold uppercase tracking-wide ${done ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : active ? "border-gold-500 bg-gold-500/25 text-gold-200" : "border-white/10 text-white/30"}`}>
                          {done ? "✓ " : ""}{STAGE_META[s]?.label ?? s}
                        </div>
                      );
                    })}
                  </div>
                  {o.deliveryDate && <p className="mt-2 text-xs text-white/45">Estimated delivery: <span className="text-ivory/75">{formatDate(o.deliveryDate)}</span></p>}
                </div>
              )}

              {/* ready-made delivery pipeline, derived from order status */}
              {tasks.length === 0 && (
                <div className="mt-5">
                  <div className="flex items-center justify-between text-xs text-white/50">
                    <span>Delivery pipeline</span>
                    <span>{o.status === "PENDING" ? "Awaiting payment confirmation" : o.status === "CONFIRMED" ? "Preparing your outfit" : o.status === "READY" ? "Ready for dispatch" : o.status === "DELIVERED" ? "Delivered" : "Preparing your outfit"}</span>
                  </div>
                  <Progress value={o.status === "DELIVERED" ? 100 : o.status === "READY" ? 75 : o.status === "CONFIRMED" ? 45 : 15} className="mt-2" />
                  <div className="mt-3 grid grid-cols-4 gap-1.5">
                    {["Order Placed", "Payment Confirmed", "Ready For Dispatch", "Delivered"].map((label, idx) => {
                      const stepIdx = o.status === "PENDING" ? 0 : o.status === "CONFIRMED" || o.status === "IN_PRODUCTION" || o.status === "QUALITY_CHECK" ? 1 : o.status === "READY" ? 2 : o.status === "DELIVERED" ? 3 : 0;
                      const done = idx < stepIdx;
                      const active = idx === stepIdx;
                      return (
                        <div key={label} className={`rounded-md border px-1 py-2 text-center text-[9px] font-semibold uppercase tracking-wide ${done ? "border-gold-500/50 bg-gold-500/10 text-gold-300" : active ? "border-gold-500 bg-gold-500/25 text-gold-200" : "border-white/10 text-white/30"}`}>
                          {done ? "✓ " : ""}{label}
                        </div>
                      );
                    })}
                  </div>
                  {o.deliveryDate && <p className="mt-2 text-xs text-white/45">Estimated delivery: <span className="text-ivory/75">{formatDate(o.deliveryDate)}</span></p>}
                </div>
              )}

              <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-ink-800 px-4 py-3">
                <div className="text-sm">
                  <span className="text-white/60">Paid </span><span className="font-semibold text-gold-400">{formatNaira(o.amountPaid)}</span>
                  <span className="text-white/60"> of {formatNaira(o.total)} · </span>
                  {balance > 0 ? <span className="font-semibold text-royal-400">{formatNaira(balance)} outstanding</span> : <span className="font-semibold text-gold-300">Fully settled</span>}
                </div>
                {balance > 0 && (
                  <div className="text-xs text-white/50">
                    {pendingPayment ? <span className="badge bg-royal-500/15 text-royal-400">Payment under review</span> : (
                      <span className="flex items-center gap-1.5"><Landmark size={13} className="text-gold-400" /> Pay balance to ABBEYSHOW OUTFIT · Zenith Bank · <span className="font-mono font-semibold text-gold-300">1213661569</span></span>
                    )}
                  </div>
                )}
                {balance <= 0 && <span className="flex items-center gap-1.5 text-xs text-gold-300"><PackageCheck size={14} /> Cleared for delivery</span>}
              </div>

              {/* installment payment history — every transaction is visible */}
              {o.payments.length > 0 && (
                <div className="mt-4">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-white/40">Payment History · {o.payments.filter((p) => p.status === "CONFIRMED").length} confirmed · {o.payments.filter((p) => p.status === "PENDING").length} under review</p>
                  <ul className="mt-2 space-y-1.5">
                    {o.payments.map((p) => (
                      <li key={p.id} className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-white/5 bg-ink-850 px-3 py-2 text-xs">
                        <span className="text-ivory/80">{formatNaira(p.amount)} <span className="text-white/40">· {p.method.replace("_", " ")}{p.reference ? ` · ref ${p.reference}` : ""}</span></span>
                        <span className="flex items-center gap-2">
                          <span className="text-white/35">{formatDate(p.createdAt)}</span>
                          <span className={`badge ${p.status === "CONFIRMED" ? "bg-emerald-500/15 text-emerald-300" : p.status === "PENDING" ? "bg-royal-500/15 text-royal-400" : "bg-white/10 text-white/40"}`}>{p.status === "CONFIRMED" ? "Confirmed" : p.status === "PENDING" ? "Under review" : "Declined"}</span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* branded invoice / receipt, printable */}
              <div className="mt-4">
                <a href={`/account/orders/${o.id}/invoice`} className="inline-flex items-center gap-1.5 rounded-lg border border-gold-500/40 bg-gold-500/5 px-3.5 py-2 text-xs font-medium text-gold-300 transition hover:bg-gold-500/15">
                  View invoice / receipt
                </a>
              </div>

              {/* acknowledge a transfer you just made */}
              {balance > 0 && !pendingPayment && !["CANCELLED", "DELIVERED"].includes(o.status) && (
                <PaymentClaimForm orderNo={o.orderNo} balance={balance} defaultEmail={user.email} compact />
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
