import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import { timeAgo } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { Bell, CheckCheck } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "Notifications" };

export default async function AdminNotificationsPage() {
  const user = await getSessionUser();
  if (!user) return <EmptyState title="Not signed in" />;
  const items = await db.notification.findMany({
    where: { OR: [{ userId: user.id }, { role: user.role }, { role: { contains: user.role } }] },
    orderBy: { createdAt: "desc" },
    take: 80,
  });

  const rolesMatch = (role: string | null) => role && role.split(",").map((r) => r.trim()).includes(user.role);

  return (
    <div>
      <p className="kicker">Command Centre</p>
      <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Notifications</h1>
      <p className="mt-2 text-sm text-white/45">Alerts for your role: new orders, payment confirmations and delivery reminders.</p>
      <div className="mt-6 space-y-3">
        {items.length === 0 ? (
          <EmptyState icon={<Bell size={26} />} title="No notifications yet" hint="New custom orders, transfer confirmations and delivery reminder alerts will appear here." />
        ) : items.map((n) => (
          <div key={n.id} className={`card flex items-start gap-4 p-5 ${n.read ? "opacity-70" : "border-gold-500/30"}`}>
            <span className={`mt-1 h-2.5 w-2.5 shrink-0 rounded-full ${n.type === "DANGER" ? "bg-royal-500" : n.type === "WARNING" ? "bg-gold-500" : n.type === "SUCCESS" ? "bg-emerald-500" : "bg-sky-500"}`} />
            <div className="flex-1">
              <p className="font-semibold text-ivory">{n.title}</p>
              <p className="mt-1 text-sm text-white/55">{n.message}</p>
              <div className="mt-2 flex items-center gap-4 text-xs text-white/35">
                <span>{timeAgo(n.createdAt)}</span>
                {n.link && <Link href={n.link} className="text-gold-400 hover:text-gold-300">Open →</Link>}
              </div>
            </div>
            {!n.read && <CheckCheck size={16} className="text-gold-400" />}
          </div>
        ))}
      </div>
    </div>
  );
}
