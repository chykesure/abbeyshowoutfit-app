import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { shortBranch, formatNaira, formatDate, cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { Wallet } from "lucide-react";
import { NewExpenseButton, ExpenseRowControls } from "./ExpenseControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Expenses" };

const CATEGORY_COLORS: Record<string, string> = {
  RENT: "bg-purple-500/15 text-purple-300", SALARIES: "bg-gold-500/15 text-gold-300",
  UTILITIES: "bg-sky-500/15 text-sky-300", MATERIALS: "bg-green-500/15 text-green-300",
  EQUIPMENT: "bg-orange-500/15 text-orange-300", MARKETING: "bg-royal-500/15 text-royal-400",
  TRANSPORT: "bg-teal-500/15 text-teal-300", MISC: "bg-white/10 text-white/55",
};

export default async function AdminExpenses() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "accounting")) return <EmptyState title="Access restricted" />;

  const expenses = await db.expense.findMany({ include: { branch: true }, orderBy: { date: "desc" } });
  const branches = await db.branch.findMany({ where: { active: true }, select: { id: true, name: true } });
  const total = expenses.reduce((s, e) => s + e.amount, 0);
  const byCategory = new Map<string, number>();
  for (const e of expenses) byCategory.set(e.category, (byCategory.get(e.category) ?? 0) + e.amount);
  const topCategories = [...byCategory.entries()].sort((a, b) => b[1] - a[1]);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Financial Records</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Expense <span className="gold-text">Ledger</span></h1>
        </div>
        <span className="card px-4 py-2 text-sm">Total recorded: <span className="font-bold text-royal-400">{formatNaira(total)}</span></span>
        <NewExpenseButton branches={branches} />
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {topCategories.slice(0, 4).map(([cat, amt]) => (
          <div key={cat} className="card p-4">
            <span className={cx("badge", CATEGORY_COLORS[cat])}>{cat}</span>
            <p className="mt-2 font-serif text-xl font-bold text-ivory">{formatNaira(amt)}</p>
            <p className="text-[11px] text-white/40">{Math.round((amt / total) * 100)}% of total spend</p>
          </div>
        ))}
      </div>

      <div className="card mt-6 overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="table-lux">
            <thead><tr><th>Date</th><th>Category</th><th>Description</th><th>Branch</th><th className="text-right">Amount</th><th></th></tr></thead>
            <tbody>
              {expenses.map((e) => (
                <tr key={e.id}>
                  <td className="text-white/50">{formatDate(e.date)}</td>
                  <td><span className={cx("badge", CATEGORY_COLORS[e.category])}>{e.category}</span></td>
                  <td className="text-ivory/85">{e.description}</td>
                  <td className="text-white/50">{shortBranch(e.branch?.name)}</td>
                  <td className="text-right font-semibold text-royal-400">-{formatNaira(e.amount)}</td>
                  <td>
                    <ExpenseRowControls expense={{ id: e.id, description: e.description, category: e.category, amount: e.amount, date: String(e.date), branchId: e.branchId }} branches={branches} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
