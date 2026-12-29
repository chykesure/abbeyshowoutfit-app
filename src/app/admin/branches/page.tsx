import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { shortBranch, formatNaira } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { BranchBar } from "../Charts";
import { MapPin, Phone, Building2, Users, ShoppingBag, Wallet } from "lucide-react";
import { EditBranchButton } from "./BranchControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Branches" };

export default async function AdminBranches() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "branches")) return <EmptyState title="Access restricted" />;

  const branches = await db.branch.findMany({
    include: { users: true, customers: true, orders: true, expenses: true },
  });

  const branchData = branches.map((b) => ({
    branch: shortBranch(b.name),
    revenue: b.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.amountPaid, 0),
    orders: b.orders.length,
  }));

  return (
    <div>
      <div>
        <p className="kicker">Network Performance</p>
        <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Branch <span className="gold-text">Command</span></h1>
      </div>

      <div className="mt-6 grid gap-5 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <h2 className="font-serif text-lg font-bold text-ivory">Revenue By Branch</h2>
          <div className="mt-4"><BranchBar data={branchData} /></div>
        </div>
        <div className="card p-5">
          <h2 className="font-serif text-lg font-bold text-ivory">Network Snapshot</h2>
          <div className="mt-4 space-y-3 text-sm">
            <p className="flex justify-between"><span className="text-white/55">Branches</span><span className="font-semibold text-ivory">{branches.length}</span></p>
            <p className="flex justify-between"><span className="text-white/55">Total orders</span><span className="font-semibold text-ivory">{branchData.reduce((s, b) => s + b.orders, 0)}</span></p>
            <p className="flex justify-between"><span className="text-white/55">Network revenue</span><span className="font-semibold text-gold-400">{formatNaira(branchData.reduce((s, b) => s + b.revenue, 0))}</span></p>
            <p className="flex justify-between"><span className="text-white/55">Best performing</span><span className="font-semibold text-gold-300">{[...branchData].sort((a, b) => b.revenue - a.revenue)[0]?.branch}</span></p>
          </div>
        </div>
      </div>

      <div className="mt-6 grid gap-5 md:grid-cols-3">
        {branches.map((b) => {
          const revenue = b.orders.filter((o) => o.status !== "CANCELLED").reduce((s, o) => s + o.amountPaid, 0);
          const expenses = b.expenses.reduce((s, e) => s + e.amount, 0);
          const staff = b.users.filter((u) => u.active).length;
          return (
            <div key={b.id} className="card p-5">
              <div className="flex items-center justify-between">
                <h2 className="font-serif text-lg font-bold text-ivory">{b.name}</h2>
                <div className="flex items-center gap-2">
                  {b.isHeadQuarter && <span className="badge bg-gold-500/15 text-gold-300">HQ</span>}
                  <EditBranchButton branch={{ id: b.id, name: b.name, code: b.code, address: b.address, city: b.city, state: b.state, phone: b.phone, email: b.email, active: b.active }} />
                </div>
              </div>
              <p className="mt-1 font-mono text-[11px] text-white/35">{b.code}</p>
              <div className="mt-3 space-y-1.5 text-xs text-white/55">
                <p className="flex items-center gap-1.5"><MapPin size={12} className="text-gold-500" /> {b.address}, {b.city}</p>
                <p className="flex items-center gap-1.5"><Phone size={12} className="text-gold-500" /> {b.phone}</p>
              </div>
              <div className="mt-4 grid grid-cols-3 gap-2 border-t border-white/10 pt-4 text-center">
                <div><p className="flex items-center justify-center gap-1 text-[10px] uppercase text-white/40"><Users size={11} /> Staff</p><p className="font-serif text-lg font-bold text-ivory">{staff}</p></div>
                <div><p className="flex items-center justify-center gap-1 text-[10px] uppercase text-white/40"><ShoppingBag size={11} /> Orders</p><p className="font-serif text-lg font-bold text-ivory">{b.orders.length}</p></div>
                <div><p className="flex items-center justify-center gap-1 text-[10px] uppercase text-white/40"><Wallet size={11} /> Clients</p><p className="font-serif text-lg font-bold text-ivory">{b.customers.length}</p></div>
              </div>
              <div className="mt-4 space-y-1 border-t border-white/10 pt-4 text-sm">
                <p className="flex justify-between"><span className="text-white/55">Revenue collected</span><span className="font-semibold text-gold-400">{formatNaira(revenue)}</span></p>
                <p className="flex justify-between"><span className="text-white/55">Expenses booked</span><span className="font-semibold text-royal-400">{formatNaira(expenses)}</span></p>
                <p className="flex justify-between"><span className="text-white/55">Net position</span><span className="font-semibold text-ivory">{formatNaira(revenue - expenses)}</span></p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
