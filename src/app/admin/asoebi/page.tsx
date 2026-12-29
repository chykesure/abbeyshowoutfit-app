import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import { Users } from "lucide-react";
import AsoEbiControls from "./AsoEbiControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Aso-Ebi Groups" };

export default async function AdminAsoEbi() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "orders")) return <EmptyState title="Access restricted" />;

  const groups = await db.asoEbiGroup.findMany({
    orderBy: { createdAt: "desc" },
    include: { members: { orderBy: { createdAt: "desc" } } },
  });

  const totalMembers = groups.reduce((s, g) => s + g.members.length, 0);
  const openGroups = groups.filter((g) => g.status === "OPEN").length;

  return (
    <div>
      <div>
        <p className="kicker">Group Orders</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Aso-Ebi <span className="gold-text">Groups</span> <Users size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Every group order opened from the website. Call the organizer to agree the bulk price, set the per-member
          price here, and track each member through to payment and delivery.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Total groups", String(groups.length), "since launch"],
          ["Open for joining", String(openGroups), "members can still submit"],
          ["Total members", String(totalMembers), "individuals on the lists"],
        ].map(([l, v, s]) => (
          <div key={l} className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-ivory">{v}</p>
            <p className="text-xs text-white/40">{s}</p>
          </div>
        ))}
      </div>

      {groups.length === 0 ? (
        <div className="mt-8"><EmptyState title="No Aso-Ebi groups yet" hint="Groups opened on the website Aso-Ebi page will appear here with their join codes." /></div>
      ) : (
        <AsoEbiControls groups={groups} />
      )}
    </div>
  );
}
