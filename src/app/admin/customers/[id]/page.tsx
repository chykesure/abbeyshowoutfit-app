import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { formatNaira, formatDate, ORDER_STATUS_META, PAYMENT_STATUS_META } from "@/lib/utils";
import { StatusPill, EmptyState, Avatar, Progress } from "@/components/ui";
import { ArrowLeft, Crown, Phone, Mail, MapPin } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function CustomerProfile({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await getSessionUser();
  if (!user || !canAccess(user, "customers")) return <EmptyState title="Access restricted" />;

  const customer = await db.customer.findUnique({
    where: { id },
    include: {
      orders: { orderBy: { createdAt: "desc" }, include: { payments: true, branch: true } },
      measurements: { orderBy: { createdAt: "desc" } },
      appointments: { orderBy: { date: "desc" } },
      branch: true,
    },
  });
  if (!customer) return <EmptyState title="Customer not found" />;

  const outstanding = customer.orders.reduce((s, o) => s + Math.max(0, o.total - o.amountPaid), 0);
  const tierProgress = { BRONZE: 20, SILVER: 45, GOLD: 70, PLATINUM: 100 }[customer.loyaltyTier] ?? 10;

  return (
    <div>
      <Link href="/admin/customers" className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-gold-400"><ArrowLeft size={13} /> Registry</Link>

      <div className="card mt-3 flex flex-wrap items-center justify-between gap-5 p-6">
        <div className="flex items-center gap-4">
          <Avatar name={customer.name} color="#C8102E" size={56} />
          <div>
            <h1 className="font-serif text-2xl font-black text-ivory">{customer.name}</h1>
            <div className="mt-1.5 flex flex-wrap gap-x-5 gap-y-1 text-sm text-white/55">
              <span className="flex items-center gap-1.5"><Phone size={13} className="text-gold-400" /> {customer.phone}</span>
              <span className="flex items-center gap-1.5"><Mail size={13} className="text-gold-400" /> {customer.email ?? "None"}</span>
              <span className="flex items-center gap-1.5"><MapPin size={13} className="text-gold-400" /> {customer.city ?? "None"}</span>
            </div>
          </div>
        </div>
        <div className="text-right">
          <span className="badge bg-gold-500/15 text-gold-300"><Crown size={12} /> {customer.loyaltyTier} · {customer.loyaltyPoints} crowns</span>
          <div className="mt-2 w-40"><Progress value={tierProgress} /></div>
          <p className="mt-1 text-[11px] text-white/40">Lifetime value {formatNaira(customer.totalSpent)}</p>
        </div>
      </div>

      <div className="mt-4 grid gap-4 sm:grid-cols-3">
        {[
          ["Lifetime Orders", String(customer.orders.length)],
          ["Outstanding Balance", formatNaira(outstanding)],
          ["Measurement Profiles", String(customer.measurements.length)],
        ].map(([l, v]) => (
          <div key={l} className="card p-4">
            <p className="text-[11px] uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-1.5 font-serif text-xl font-bold text-ivory">{v}</p>
          </div>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-3">
        <div className="card overflow-hidden p-0 lg:col-span-2">
          <h2 className="p-5 pb-3 font-serif text-lg font-bold text-ivory">Order History</h2>
          <div className="overflow-x-auto">
            <table className="table-lux">
              <thead><tr><th>Order</th><th>Status</th><th>Payment</th><th>Total</th><th>Date</th></tr></thead>
              <tbody>
                {customer.orders.map((o) => (
                  <tr key={o.id}>
                    <td><Link href={`/admin/orders/${o.id}`} className="font-mono text-gold-400">{o.orderNo}</Link></td>
                    <td><StatusPill meta={ORDER_STATUS_META[o.status]} /></td>
                    <td><StatusPill meta={PAYMENT_STATUS_META[o.paymentStatus]} /></td>
                    <td className="font-semibold">{formatNaira(o.total)}</td>
                    <td className="text-white/45">{formatDate(o.createdAt)}</td>
                  </tr>
                ))}
                {customer.orders.length === 0 && <tr><td colSpan={5} className="text-center text-white/40">No orders yet</td></tr>}
              </tbody>
            </table>
          </div>
        </div>

        <div className="space-y-5">
          <div className="card p-5">
            <h2 className="font-serif text-lg font-bold text-ivory">Measurement Archive</h2>
            <div className="mt-4 space-y-3">
              {customer.measurements.length === 0 && <p className="text-sm text-white/40">No profiles yet.</p>}
              {customer.measurements.slice(0, 4).map((m) => (
                <div key={m.id} className="rounded-lg border border-white/10 bg-ink-800 p-3.5">
                  <p className="text-sm font-semibold text-ivory/85">{m.label}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wide text-gold-500">{m.template.replace("_", " ")} · {formatDate(m.createdAt)}</p>
                  <div className="mt-2 grid grid-cols-3 gap-x-4 gap-y-1 text-[11px] text-white/55">
                    {([["Chest", m.chest], ["Waist", m.waist], ["Hips", m.hips], ["Shoulder", m.shoulder], ["Sleeve", m.sleeveLength], ["Length", m.shirtLength ?? m.gownLength]] as Array<[string, number | null]>).filter(([, v]) => v != null).map(([l, v]) => (
                      <span key={l}>{l}: <span className="font-semibold text-ivory/85">{v}&quot;</span></span>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="font-serif text-lg font-bold text-ivory">Fitting Appointments</h2>
            <div className="mt-3 space-y-2.5">
              {customer.appointments.length === 0 && <p className="text-sm text-white/40">None scheduled.</p>}
              {customer.appointments.slice(0, 4).map((a) => (
                <div key={a.id} className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-3.5 py-2.5 text-sm">
                  <span className="text-ivory/80">{a.type} · {formatDate(a.date)} {a.time}</span>
                  <span className={`badge ${a.status === "SCHEDULED" ? "bg-gold-500/15 text-gold-300" : "bg-white/10 text-white/50"}`}>{a.status}</span>
                </div>
              ))}
            </div>
          </div>

          {customer.notes && (
            <div className="card p-5">
              <h2 className="font-serif text-lg font-bold text-ivory">Client Notes</h2>
              <p className="mt-2 text-sm italic leading-relaxed text-white/60">&ldquo;{customer.notes}&rdquo;</p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
