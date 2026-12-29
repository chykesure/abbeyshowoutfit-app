import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { formatNaira, formatDate, ORDER_STATUS_META, PAYMENT_STATUS_META, progressFromStatus } from "@/lib/utils";
import { StatusPill, Progress, EmptyState, Avatar } from "@/components/ui";
import { Package, Wallet, Crown, CalendarClock, ArrowRight } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "My Dashboard" };

export default async function AccountDashboard() {
  const user = await getSessionUser();
  if (!user?.customerId) return <EmptyState title="No customer profile linked" hint="Contact support to link your profile." />;

  const customer = await db.customer.findUnique({
    where: { id: user.customerId },
    include: {
      orders: { orderBy: { createdAt: "desc" }, include: { items: true, payments: true } },
      appointments: { where: { status: "SCHEDULED" }, orderBy: { date: "asc" } },
    },
  });
  if (!customer) return <EmptyState title="Profile not found" />;

  const activeOrders = customer.orders.filter((o) => !["DELIVERED", "CANCELLED"].includes(o.status));
  const outstanding = customer.orders.reduce((s, o) => s + (o.total - o.amountPaid), 0);
  const upcomingAppt = customer.appointments[0];

  return (
    <div>
      {/* welcome banner */}
      <div className="card relative overflow-hidden p-6 sm:p-8">
        <div className="pattern-bg absolute inset-0 opacity-40" />
        <div className="relative flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <Avatar name={customer.name} color="#C8102E" size={54} />
            <div>
              <p className="font-serif text-2xl font-black text-ivory">Welcome back, <span className="gold-text">{customer.name.split(" ")[0]}</span></p>
              <p className="mt-1 text-sm text-white/55">{customer.email} · {customer.phone}</p>
            </div>
          </div>
          <div className="rounded-xl border border-gold-500/30 bg-gold-500/10 px-5 py-3 text-center">
            <p className="text-[10px] font-bold uppercase tracking-wider text-gold-400">Loyalty Tier</p>
            <p className="mt-0.5 font-serif text-xl font-bold text-gold-300"><Crown size={16} className="mr-1 inline" />{customer.loyaltyTier}</p>
            <p className="text-[11px] text-white/50">{customer.loyaltyPoints} crowns</p>
          </div>
        </div>
      </div>

      {/* stats */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {[
          { label: "Active Orders", value: String(activeOrders.length), icon: <Package size={18} />, accent: "#D4A017", sub: "In progress at the atelier" },
          { label: "Lifetime Orders", value: String(customer.orders.length), icon: <Package size={18} />, accent: "#C8102E", sub: "Since you joined the house" },
          { label: "Outstanding Balance", value: formatNaira(outstanding), icon: <Wallet size={18} />, accent: outstanding > 0 ? "#E74C3C" : "#2ECC71", sub: outstanding > 0 ? "Settle to unlock delivery" : "All settled, royal credit" },
          { label: "Next Fitting", value: upcomingAppt ? formatDate(upcomingAppt.date) : ", ", icon: <CalendarClock size={18} />, accent: "#8E44AD", sub: upcomingAppt ? `${upcomingAppt.type} · ${upcomingAppt.time ?? ""}` : "Book via your sales officer" },
        ].map((s) => (
          <div key={s.label} className="card relative overflow-hidden p-5">
            <div className="absolute left-0 top-0 h-full w-1" style={{ background: s.accent }} />
            <div className="flex items-start justify-between">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{s.label}</p>
                <p className="mt-2 font-serif text-2xl font-bold text-ivory">{s.value}</p>
                <p className="mt-1 text-xs text-white/45">{s.sub}</p>
              </div>
              <div className="rounded-lg p-2.5" style={{ background: `${s.accent}1f`, color: s.accent }}>{s.icon}</div>
            </div>
          </div>
        ))}
      </div>

      {/* orders */}
      <div className="mt-8 flex items-center justify-between">
        <h2 className="font-serif text-xl font-bold text-ivory">My Orders</h2>
        <Link href="/account/orders" className="text-xs font-semibold text-gold-400 hover:text-gold-300">View all <ArrowRight size={12} className="inline" /></Link>
      </div>
      <div className="mt-4 space-y-4">
        {customer.orders.length === 0 ? (
          <EmptyState title="No orders yet" hint="Shop the collection or commission a bespoke piece." />
        ) : customer.orders.slice(0, 5).map((o) => (
          <Link key={o.id} href={`/account/orders/${o.id}`} className="card-hover block p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-sm font-bold text-gold-400">{o.orderNo}</p>
                <p className="mt-1 text-xs text-white/45">{o.type === "CUSTOM" ? "Bespoke" : "Ready-made"} · {o.items.length} item{o.items.length > 1 ? "s" : ""} · placed {formatDate(o.createdAt)}</p>
              </div>
              <div className="flex items-center gap-3">
                <StatusPill meta={ORDER_STATUS_META[o.status]} />
                <StatusPill meta={PAYMENT_STATUS_META[o.paymentStatus]} />
                <span className="font-serif text-lg font-bold text-ivory">{formatNaira(o.total)}</span>
              </div>
            </div>
            <div className="mt-3 flex items-center gap-3">
              <Progress value={progressFromStatus(o.status)} className="flex-1" />
              <span className="text-xs text-white/45">{progressFromStatus(o.status)}%</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
