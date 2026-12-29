import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { formatNaira, formatDate, formatDateTime, ORDER_STATUS_META, PAYMENT_STATUS_META, STAGE_META } from "@/lib/utils";
import { StatusPill, EmptyState, Progress, Avatar } from "@/components/ui";
import { PaymentConfirmRow, OrderStatusControl, RecordPaymentForm } from "./OrderControls";
import { EditOrderButton } from "./OrderEditForm";
import Link from "next/link";
import { ArrowLeft, Landmark, Ruler, Scissors } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AdminOrderDetail({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || !canAccess(user, "orders")) return <EmptyState title="Access restricted" />;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      customer: { include: { measurements: { orderBy: { createdAt: "desc" } }, orders: { select: { id: true } } } },
      items: true, payments: { orderBy: { createdAt: "desc" } },
      productionTasks: { orderBy: { createdAt: "asc" }, include: { tailor: true } },
      branch: true,
    },
  });
  if (!order) return <EmptyState title="Order not found" />;

  const tailors = await db.user.findMany({ where: { role: "TAILOR", active: true }, select: { id: true, name: true } });
  const balance = Math.max(0, order.total - order.amountPaid);
  const canConfirm = ["ACCOUNTANT", "MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER"].includes(user.role);
  const activeTask = order.productionTasks.find((t) => t.status !== "COMPLETED");
  const stageOrder = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"];

  return (
    <div>
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-gold-400"><ArrowLeft size={13} /> All orders</Link>

      <div className="mt-3 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="font-mono text-2xl font-bold text-gold-400">{order.orderNo}</p>
          <p className="mt-1 text-sm text-white/50">
            {order.type === "CUSTOM" ? "Bespoke tailoring" : "Ready-made"} · via {order.channel} · {order.branch?.name ?? "Unassigned"} · placed {formatDate(order.createdAt)}
            {order.priority === "EXPRESS" && <span className="ml-2 badge bg-gold-500/15 text-gold-300">EXPRESS</span>}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusPill meta={ORDER_STATUS_META[order.status]} />
          <StatusPill meta={PAYMENT_STATUS_META[order.paymentStatus]} />
        </div>
      </div>

      <div className="mt-6 grid gap-5 lg:grid-cols-3">
        {/* main column */}
        <div className="space-y-5 lg:col-span-2">
          {/* customer */}
          <div className="card p-5">
            <div className="flex items-center justify-between">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Avatar name={order.customer.name} size={30} /> {order.customer.name}</h2>
              <Link href={`/admin/customers/${order.customer.id}`} className="text-xs font-semibold text-gold-400">Full profile →</Link>
            </div>
            <div className="mt-3 grid gap-x-6 gap-y-1.5 text-sm text-white/60 sm:grid-cols-2">
              <p>{order.customer.email ?? "None"}</p>
              <p>{order.customer.phone}</p>
              <p>{order.customer.city ?? "None"}, {order.customer.loyaltyTier} tier</p>
              <p>{order.customer.orders.length} lifetime orders</p>
            </div>
          </div>

          {/* custom order spec */}
          {order.type === "CUSTOM" && (
            <div className="card p-5">
              <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Scissors size={16} className="text-gold-400" /> Bespoke Specification</h2>
              <div className="mt-3 grid gap-3 text-sm sm:grid-cols-2">
                <div><span className="text-white/45">Garment:</span> <span className="text-ivory">{order.clothingType ?? "None"}</span></div>
                <div><span className="text-white/45">Occasion:</span> <span className="text-ivory">{order.occasion ?? "None"}</span></div>
                <div><span className="text-white/45">Fabric:</span> <span className="text-ivory">{order.fabricChoice ?? "None"}</span></div>
                <div><span className="text-white/45">Quote:</span> <span className="text-ivory">{order.quotationPrice ? formatNaira(order.quotationPrice) : ", "}</span></div>
              </div>
              {order.designNotes && <p className="mt-3 rounded-lg border border-gold-500/20 bg-gold-500/5 p-3 text-sm italic text-white/65">&ldquo;{order.designNotes}&rdquo;</p>}
              {order.customer.measurements.length > 0 && (
                <div className="mt-4 border-t border-white/10 pt-4">
                  <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-gold-500"><Ruler size={13} /> Measurement on file, {order.customer.measurements[0].label}</p>
                  <div className="mt-2.5 grid grid-cols-3 gap-x-6 gap-y-1.5 text-xs sm:grid-cols-4">
                    {([
                      ["Neck", order.customer.measurements[0].neck], ["Shoulder", order.customer.measurements[0].shoulder],
                      ["Chest", order.customer.measurements[0].chest], ["Waist", order.customer.measurements[0].waist],
                      ["Sleeve", order.customer.measurements[0].sleeveLength], ["Shirt L", order.customer.measurements[0].shirtLength],
                      ["Hips", order.customer.measurements[0].hips], ["Trouser L", order.customer.measurements[0].trouserLength],
                    ] as Array<[string, number | null]>).filter(([, v]) => v != null).map(([label, v]) => (
                      <span key={label} className="text-white/55">{label}: <span className="font-semibold text-ivory/85">{v}&quot;</span></span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* items */}
          <div className="card p-5">
            <h2 className="font-serif text-lg font-bold text-ivory">Items ({order.items.length})</h2>
            <div className="overflow-x-auto"><table className="table-lux mt-3">
              <thead><tr><th>Item</th><th>Spec</th><th>Qty</th><th>Unit</th><th>Line Total</th></tr></thead>
              <tbody>
                {order.items.map((i) => (
                  <tr key={i.id}>
                    <td>{i.name}</td>
                    <td className="text-white/50">{[i.size, i.color].filter(Boolean).join(" · ") || ", "}</td>
                    <td>×{i.quantity}</td>
                    <td>{formatNaira(i.unitPrice)}</td>
                    <td className="font-semibold">{formatNaira(i.unitPrice * i.quantity)}</td>
                  </tr>
                ))}
              </tbody>
            </table></div>
            <div className="mt-4 space-y-1.5 border-t border-white/10 pt-4 text-sm">
              <div className="flex justify-between text-white/55"><span>Subtotal</span><span>{formatNaira(order.subtotal)}</span></div>
              {order.discount > 0 && <div className="flex justify-between text-gold-300"><span>Discount</span><span>-{formatNaira(order.discount)}</span></div>}
              {order.deliveryFee > 0 && <div className="flex justify-between text-white/55"><span>Delivery</span><span>{formatNaira(order.deliveryFee)}</span></div>}
              <div className="flex justify-between border-t border-white/10 pt-2 font-serif text-lg font-bold"><span className="text-ivory">Total</span><span className="text-gold-400">{formatNaira(order.total)}</span></div>
            </div>
          </div>

          {/* production */}
          {order.productionTasks.length > 0 && (
            <div className="card p-5">
              <h2 className="font-serif text-lg font-bold text-ivory">Production Trail</h2>
              <div className="mt-4 space-y-3">
                {order.productionTasks.map((t) => (
                  <div key={t.id} className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-white/10 bg-ink-800 px-4 py-3">
                    <div className="flex items-center gap-3">
                      <span className={`badge ${t.status === "COMPLETED" ? "bg-gold-500/15 text-gold-300" : t.status === "IN_PROGRESS" ? "bg-royal-500/15 text-royal-400" : "bg-white/10 text-white/50"}`}>{STAGE_META[t.stage]?.label ?? t.stage}</span>
                      <div>
                        <p className="text-sm text-ivory/85">{t.tailor?.name ?? "Unassigned"}</p>
                        <p className="text-[11px] text-white/40">
                          {t.status === "COMPLETED" ? `Done ${formatDate(t.completedAt)}` : t.startedAt ? `Started ${formatDate(t.startedAt)}` : "Not started"}
                          {t.deadline ? ` · deadline ${formatDate(t.deadline)}` : ""}
                        </p>
                      </div>
                    </div>
                    {t.notes && <p className="text-xs italic text-white/40">{t.notes}</p>}
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {/* side column */}
        <div className="space-y-5">
          {/* status control */}
          <div className="card p-5">
            <h2 className="mb-3 font-serif text-lg font-bold text-ivory">Order Status</h2>
            <OrderStatusControl orderId={order.id} current={order.status} />
            <p className="mt-3 text-xs text-white/40">Delivery promise: {formatDate(order.deliveryDate)} {order.deliveryAddress ? `· ${order.deliveryAddress}` : ""}</p>
            <div className="mt-4 border-t border-white/10 pt-4">
              <EditOrderButton order={{ id: order.id, deliveryDate: order.deliveryDate ? String(order.deliveryDate) : null, priority: order.priority, quotationPrice: order.quotationPrice, notes: order.notes }} canEdit={canConfirm} />
            </div>
          </div>

          {/* payments */}
          <div className="card p-5">
            <h2 className="mb-3 flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Landmark size={16} className="text-gold-400" /> Payments</h2>
            <div className="space-y-3">
              {order.payments.map((p) => (
                <div key={p.id} className="rounded-lg border border-white/10 bg-ink-800 p-3.5">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-ivory">{formatNaira(p.amount)}</span>
                    <span className={`badge ${p.status === "CONFIRMED" ? "bg-gold-500/15 text-gold-300" : p.status === "PENDING" ? "bg-royal-500/15 text-royal-400" : "bg-white/10 text-white/50"}`}>{p.status}</span>
                  </div>
                  <p className="mt-1 text-[11px] text-white/45">{p.method.replace("_", " ")} {p.reference ? `· ${p.reference}` : ""} · {formatDateTime(p.createdAt)}</p>
                  {p.status === "PENDING" && canConfirm && (
                    <div className="mt-2.5"><PaymentConfirmRow orderId={order.id} payment={{ ...p, createdAt: String(p.createdAt) }} /></div>
                  )}
                </div>
              ))}
              {order.payments.length === 0 && <p className="text-sm text-white/40">No payments yet, awaiting client transfer.</p>}
            </div>
            {balance > 0 && (
              <div className="mt-4 border-t border-white/10 pt-4">
                <p className="mb-2 text-xs text-white/50">Outstanding: <span className="font-semibold text-royal-400">{formatNaira(balance)}</span></p>
                {canConfirm && <RecordPaymentForm orderId={order.id} balance={balance} />}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
