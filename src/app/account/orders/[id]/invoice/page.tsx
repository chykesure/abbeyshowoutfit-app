import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatNaira, formatDate, formatDateTime, COMPANY, PAYMENT_STATUS_META } from "@/lib/utils";
import PrintButton from "./PrintButton";

export const dynamic = "force-dynamic";
export const metadata = { title: "Invoice" };

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  const { id } = await params;

  const order = await db.order.findUnique({
    where: { id },
    include: {
      customer: { select: { name: true, phone: true, email: true, address: true } },
      branch: { select: { name: true, address: true } },
      items: true,
      payments: { orderBy: { createdAt: "asc" } },
    },
  }).catch(() => null);

  if (!order) notFound();

  // only the owner or staff may see the invoice
  if (user.role === "CUSTOMER") {
    const owner = await db.customer.findUnique({ where: { id: order.customerId }, select: { userId: true } });
    if (owner?.userId !== user.id) redirect("/account/orders");
  }

  const balance = Math.max(0, order.total - order.amountPaid);
  const confirmed = order.payments.filter((p) => p.status === "CONFIRMED");

  return (
    <div className="bg-ivory py-8 print:py-0">
      <div className="mx-auto max-w-3xl px-4">
        <div className="mb-4 flex items-center justify-between print:hidden">
          <Link href="/account/orders" className="text-sm text-ink-700 underline">Back to my orders</Link>
          <PrintButton />
        </div>

        {/* letterhead */}
        <div className="rounded-xl border border-black/10 bg-white p-8 print:rounded-none print:border-none">
          <div className="flex items-start justify-between gap-4 border-b-2 border-[#D4A017] pb-5">
            <div className="flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/logo.png" alt={COMPANY.name} className="h-16 w-auto rounded-md" />
              <div>
                <p className="font-serif text-xl font-black text-[#0A0A0A]">ABBEYSHOW<span className="text-[#C8102E]">OUTFIT</span></p>
                <p className="text-[11px] italic text-[#B8860B]">&ldquo;{COMPANY.tagline}&rdquo; · Since {COMPANY.established}</p>
              </div>
            </div>
            <div className="text-right text-[11px] leading-relaxed text-black/60">
              <p className="font-semibold text-black">{COMPANY.branches[0].name}</p>
              <p>{COMPANY.branches[0].address}</p>
              <p>{COMPANY.phone} · {COMPANY.email}</p>
            </div>
          </div>

          <div className="mt-5 flex flex-wrap items-start justify-between gap-4">
            <div>
              <p className="font-serif text-2xl font-black text-[#0A0A0A]">INVOICE</p>
              <p className="mt-0.5 font-mono text-sm font-bold text-[#C8102E]">{order.orderNo}</p>
              <p className="mt-1 text-[11px] text-black/55">Issued {formatDate(order.createdAt)} · {order.type === "CUSTOM" ? "Bespoke commission" : "Ready-to-wear purchase"}</p>
            </div>
            <div className="text-right text-[11px] leading-relaxed text-black/60">
              <p className="font-semibold uppercase tracking-wider text-black/45">Billed to</p>
              <p className="text-sm font-semibold text-black">{order.customer.name}</p>
              <p>{order.customer.phone}</p>
              {order.customer.email && <p>{order.customer.email}</p>}
              {order.deliveryAddress && <p className="max-w-52">{order.deliveryAddress}</p>}
            </div>
          </div>

          {/* items */}
          <table className="mt-6 w-full text-left text-[12px]">
            <thead>
              <tr className="border-b border-black/20 text-[10px] uppercase tracking-wider text-black/50">
                <th className="py-2">Item</th>
                <th className="py-2">Size / Colour</th>
                <th className="py-2 text-center">Qty</th>
                <th className="py-2 text-right">Unit</th>
                <th className="py-2 text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((it) => (
                <tr key={it.id} className="border-b border-black/5">
                  <td className="py-2.5 font-medium text-black/85">{it.name}{it.productId ? "" : <span className="ml-1 text-[10px] text-black/40">(bespoke)</span>}</td>
                  <td className="py-2.5 text-black/60">{[it.size, it.color].filter(Boolean).join(" · ") || "—"}</td>
                  <td className="py-2.5 text-center text-black/70">{it.quantity}</td>
                  <td className="py-2.5 text-right text-black/70">{formatNaira(it.unitPrice)}</td>
                  <td className="py-2.5 text-right font-semibold text-black">{formatNaira(it.unitPrice * it.quantity)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          {/* totals */}
          <div className="mt-5 flex justify-end">
            <div className="w-full max-w-64 space-y-1.5 text-[12px]">
              <div className="flex justify-between text-black/65"><span>Subtotal</span><span>{formatNaira(order.subtotal)}</span></div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Discount{order.couponCode ? ` (${order.couponCode})` : ""}{order.pointsRedeemed > 0 ? ` · ${order.pointsRedeemed} pts` : ""}</span>
                  <span>-{formatNaira(order.discount)}</span>
                </div>
              )}
              <div className="flex justify-between text-black/65"><span>Delivery</span><span>{order.deliveryFee === 0 ? "Free" : formatNaira(order.deliveryFee)}</span></div>
              <div className="flex justify-between border-t border-black/20 pt-1.5 font-serif text-base font-black text-black"><span>Total</span><span>{formatNaira(order.total)}</span></div>
              <div className="flex justify-between text-emerald-700"><span>Amount paid</span><span>{formatNaira(order.amountPaid)}</span></div>
              {balance > 0 && <div className="flex justify-between font-semibold text-[#C8102E]"><span>Balance due</span><span>{formatNaira(balance)}</span></div>}
            </div>
          </div>

          {/* payment ledger */}
          {confirmed.length > 0 && (
            <div className="mt-6">
              <p className="text-[10px] font-semibold uppercase tracking-wider text-black/50">Payment history (confirmed transfers only)</p>
              <table className="mt-2 w-full text-left text-[11px]">
                <tbody>
                  {confirmed.map((p) => (
                    <tr key={p.id} className="border-b border-black/5">
                      <td className="py-2 text-black/65">{formatDateTime(p.confirmedAt ?? p.createdAt)}</td>
                      <td className="py-2 text-black/65">{p.method.replace("_", " ")}{p.reference ? ` · ref ${p.reference}` : ""}</td>
                      <td className="py-2 text-right font-semibold text-black">{formatNaira(p.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {/* footer */}
          <div className="mt-7 border-t border-black/10 pt-4 text-[10px] leading-relaxed text-black/55">
            <p><span className="font-semibold text-black">Payments to:</span> {COMPANY.bank.accountName} · {COMPANY.bank.bankName} · {COMPANY.bank.accountNumber} (official company account only)</p>
            <p className="mt-1">Payment status: <span className="font-semibold">{PAYMENT_STATUS_META[order.paymentStatus]?.label ?? order.paymentStatus}</span>. Thank you for dressing with {COMPANY.name} — every payment is recorded transparently on this ledger.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
