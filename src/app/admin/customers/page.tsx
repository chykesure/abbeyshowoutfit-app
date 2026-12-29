import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { shortBranch, formatNaira, formatDate, initials, cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { Users, Crown } from "lucide-react";
import { EditCustomerButton, NewCustomerButton } from "./CustomerModals";

export const dynamic = "force-dynamic";
export const metadata = { title: "Customers (CRM)" };

const TIER_COLORS: Record<string, string> = {
  PLATINUM: "bg-white/15 text-white", GOLD: "bg-gold-500/15 text-gold-300",
  SILVER: "bg-slate-400/15 text-slate-300", BRONZE: "bg-orange-700/25 text-orange-300",
};

export default async function AdminCustomers({ searchParams }: { searchParams: Promise<{ q?: string; tier?: string }> }) {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "customers")) return <EmptyState title="Access restricted" />;

  const { q, tier } = await searchParams;
  const where: Record<string, unknown> = {};
  if (tier) where.loyaltyTier = tier;
  if (q) where.name = { contains: q };
  const customers = await db.customer.findMany({
    where,
    orderBy: { totalSpent: "desc" },
    include: { orders: { select: { id: true } }, branch: true },
  });
  const tiers = ["PLATINUM", "GOLD", "SILVER", "BRONZE"];

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Client Relations</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Customer <span className="gold-text">Registry</span></h1>
        </div>
        <p className="text-sm text-white/45">{customers.length} client(s)</p>
        <NewCustomerButton />
      </div>

      <div className="mt-5 flex flex-wrap gap-2">
        <Link href="/admin/customers" className={cx("badge border", !tier ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>All tiers</Link>
        {tiers.map((t) => (
          <Link key={t} href={`/admin/customers?tier=${t}`} className={cx("badge border", tier === t ? "border-gold-500 bg-gold-500/15 text-gold-300" : "border-white/10 bg-ink-800 text-white/55")}>
            {t}
          </Link>
        ))}
      </div>

      {customers.length === 0 ? (
        <div className="mt-8"><EmptyState icon={<Users size={26} />} title="No customers found" /></div>
      ) : (
        <div className="card mt-6 overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table className="table-lux">
              <thead><tr><th>Client</th><th>Contact</th><th>Branch</th><th>Tier</th><th>Orders</th><th>Lifetime Value</th><th>Since</th><th></th></tr></thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c.id}>
                    <td>
                      <Link href={`/admin/customers/${c.id}`} className="flex items-center gap-3">
                        <span className="flex h-8 w-8 items-center justify-center rounded-full text-[11px] font-bold text-ink-950" style={{ background: "#C8102E" }}>{initials(c.name)}</span>
                        <span>
                          <span className="block font-medium text-ivory/90">{c.name}</span>
                          <span className="block text-[11px] text-white/40">{c.gender ?? "None"}</span>
                        </span>
                      </Link>
                    </td>
                    <td className="text-white/55">{c.phone}<br /><span className="text-[11px] text-white/35">{c.email ?? ""}</span></td>
                    <td className="text-white/55">{shortBranch(c.branch?.name)}</td>
                    <td><span className={cx("badge", TIER_COLORS[c.loyaltyTier])}><Crown size={11} /> {c.loyaltyTier}</span></td>
                    <td>{c.orders.length}</td>
                    <td className="font-semibold text-gold-400">{formatNaira(c.totalSpent)}</td>
                    <td className="text-white/45">{formatDate(c.createdAt)}</td>
                    <td>
                      <div className="flex justify-end">
                        <EditCustomerButton customer={{ id: c.id, name: c.name, phone: c.phone, whatsapp: c.whatsapp, email: c.email, gender: c.gender, city: c.city, address: c.address, notes: c.notes, loyaltyTier: c.loyaltyTier }} />
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
