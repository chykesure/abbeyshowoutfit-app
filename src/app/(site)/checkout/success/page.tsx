import Link from "next/link";
import { db } from "@/lib/db";
import { formatNaira, formatDateTime, COMPANY } from "@/lib/utils";
import BankDetails from "@/components/BankDetails";
import PaymentClaimForm from "@/components/PaymentClaimForm";
import { PackageSearch, PartyPopper, MessageCircle } from "lucide-react";

export const dynamic = "force-dynamic";

export const metadata = { title: "Order Confirmed" };

export default async function CheckoutSuccess({ searchParams }: { searchParams: Promise<{ order?: string }> }) {
  const { order: orderNo } = await searchParams;
  const order = orderNo ? await db.order.findUnique({
    where: { orderNo },
    include: { items: true, customer: true },
  }) : null;

  return (
    <div className="bg-ink-900">
      <div className="container-lux max-w-3xl py-16">
        <div className="card relative overflow-hidden p-8 text-center sm:p-12">
          <div className="pattern-bg absolute inset-0 opacity-40" />
          <div className="relative">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full border border-gold-500/40 bg-gold-500/10">
              <PartyPopper size={28} className="text-gold-400" />
            </div>
            <h1 className="mt-5 font-serif text-3xl font-black text-ivory">Order Received, <span className="gold-text">Your Majesty</span></h1>
            <p className="mt-3 text-sm leading-relaxed text-white/60">
              Your order has been placed. Transfer the amount below to confirm, and production begins immediately after we verify your payment.
            </p>

            {order ? (
              <>
                <div className="mx-auto mt-8 max-w-md rounded-xl border border-gold-500/30 bg-ink-800 p-5">
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">Your Tracking Number</p>
                  <p className="mt-1.5 font-mono text-2xl font-bold tracking-wider text-gold-400">{order.orderNo}</p>
                </div>

                {/* payment box */}
                <div className="mx-auto mt-6 max-w-md rounded-xl border border-white/10 bg-ink-850 p-5 text-left">
                  <p className="text-sm font-semibold text-ivory">Payment Confirmation</p>
                  <p className="mt-2 text-sm leading-relaxed text-white/65">
                    Transfer the exact amount below to the official Abbeyshowoutfit account, then send your receipt on WhatsApp and we confirm instantly. Production begins immediately after verification.
                  </p>
                  <div className="mt-4">
                    <BankDetails amount={formatNaira(order.total)} orderNo={order.orderNo} compact />
                  </div>
                  <a href={`https://wa.me/2347033185865?text=${encodeURIComponent(`Hello Abbeyshowoutfit, I just transferred payment for order ${order.orderNo}. Here is my receipt.`)}`} target="_blank" rel="noopener noreferrer" className="mt-4 inline-flex items-center gap-2 rounded-lg bg-[#25D366] px-4 py-2.5 text-sm font-semibold text-white transition hover:brightness-110">
                    <MessageCircle size={15} /> Send Receipt On WhatsApp
                  </a>
                  <div className="gold-divider my-4" />
                  <p className="text-sm font-semibold text-ivory">Already made the transfer?</p>
                  <PaymentClaimForm orderNo={order.orderNo} balance={Math.max(0, order.total - order.amountPaid)} defaultEmail={order.customer.email ?? undefined} />
                </div>

                {/* items */}
                <div className="mx-auto mt-6 max-w-md rounded-xl border border-white/10 bg-ink-850 p-5 text-left">
                  <p className="mb-3 text-sm font-semibold text-ivory">Items ({order.items.length})</p>
                  <ul className="space-y-2 text-sm text-white/65">
                    {order.items.map((i) => (
                      <li key={i.id} className="flex justify-between gap-3">
                        <span>{i.name} <span className="text-white/35">×{i.quantity}{i.size ? ` · ${i.size}` : ""}</span></span>
                        <span className="shrink-0">{formatNaira(i.unitPrice * i.quantity)}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="mt-3 text-xs text-white/40">Placed {formatDateTime(order.createdAt)} · Estimated delivery {formatDateTime(order.deliveryDate)}</p>
                </div>
              </>
            ) : (
              <p className="mt-8 text-sm text-white/50">Order placed. Check your email for the tracking number.</p>
            )}

            <div className="mt-9 flex flex-wrap justify-center gap-4">
              <Link href={`/track?order=${orderNo ?? ""}`} className="btn-gold px-6 py-3"><PackageSearch size={16} /> Track This Order</Link>
              <Link href="/shop" className="btn-ghost px-6 py-3">Continue Shopping</Link>
            </div>
            <p className="mt-6 text-xs text-white/40">Questions? WhatsApp us on {COMPANY.phone}, quote your tracking number.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
