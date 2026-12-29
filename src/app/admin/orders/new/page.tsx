import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import WalkInWizard from "./WalkInWizard";
import { ArrowLeft } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "New Walk-In Order" };

export default async function NewWalkInOrderPage() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "orders")) return <EmptyState title="Access restricted" />;

  const [customers, branches] = await Promise.all([
    db.customer.findMany({
      orderBy: { createdAt: "desc" },
      take: 200,
      select: { id: true, name: true, phone: true, whatsapp: true, email: true, gender: true, city: true, address: true },
    }),
    db.branch.findMany({ where: { active: true }, orderBy: { isHeadQuarter: "desc" } }),
  ]);

  const customerIds = customers.map((c) => c.id);
  const measurements = await db.measurement.findMany({
    where: { customerId: { in: customerIds } },
    orderBy: { createdAt: "desc" },
    select: { id: true, customerId: true, label: true, template: true, createdAt: true },
  });

  return (
    <div>
      <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/50 transition hover:text-gold-300">
        <ArrowLeft size={13} /> Back to orders
      </Link>
      <div className="mt-2">
        <p className="kicker">Show Room Counter</p>
        <h1 className="mt-1 font-serif text-3xl font-black text-ivory">
          New <span className="gold-text">Walk-In Order</span>
        </h1>
        <p className="mt-2 max-w-2xl text-sm text-white/50">
          A customer just walked in with a sewing commission. Capture their details, take the measurements, agree the
          price, collect the part payment and the outfit lands on the production board instantly.
        </p>
      </div>
      <WalkInWizard
        customers={customers}
        branches={branches.map((b) => ({ code: b.code, name: b.name, city: b.city }))}
        measurements={measurements.map((m) => ({ ...m, createdAt: m.createdAt.toISOString() }))}
        staffName={user.name}
      />
    </div>
  );
}
