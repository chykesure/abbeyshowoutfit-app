import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import AdminSidebar from "./AdminSidebar";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  // customers go to their portal; every staff role (built-in or custom) enters the dashboard
  if (user.role === "CUSTOMER") redirect("/account");

  const unreadCount = await db.notification.count({
    where: {
      read: false,
      OR: [{ userId: user.id }, { role: { contains: user.role } }],
    },
  });

  // unhandled website contact-form messages, shown as a badge next to Messages
  const unreadMessages = await db.contactMessage.count({ where: { handled: false } });

  // security watch badge: warnings + critical events in the last 24h (only for MD/GM)
  const securityAlerts = canAccess(user, "security")
    ? await db.securityEvent.count({
        where: { severity: { in: ["WARNING", "CRITICAL"] }, createdAt: { gte: new Date(Date.now() - 24 * 3600 * 1000) } },
      })
    : 0;

  return (
    <div className="flex min-h-screen bg-ink-900">
      <AdminSidebar user={{ name: user.name, role: user.role, roleLabel: user.roleLabel, email: user.email, avatarColor: user.avatarColor, modules: user.modules }} unreadCount={unreadCount} unreadMessages={unreadMessages} securityAlerts={securityAlerts} />
      <div className="min-w-0 flex-1">
        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
