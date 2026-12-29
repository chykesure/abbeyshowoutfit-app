import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { getReminderData } from "@/lib/reminders";
import { EmptyState } from "@/components/ui";
import RemindersClient from "./RemindersClient";

export const dynamic = "force-dynamic";
export const metadata = { title: "Delivery Reminders" };

export default async function DeliveryRemindersPage() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "production")) return <EmptyState title="Access restricted" />;

  const { settings, needsAttention, inFirstWindow, horizon } = await getReminderData();
  const tailors = await db.user.findMany({
    where: { role: "PRODUCTION_MANAGER", active: true },
    select: { name: true },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Never Disappoint A Customer</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">
            Delivery <span className="gold-text">Reminders</span>
          </h1>
          <p className="mt-2 max-w-2xl text-sm text-white/50">
            Every outfit with a promised delivery date appears here automatically. When an order enters the reminder
            window, the engine alerts {tailors.length > 0 ? "the production leadership" : "the team"} and this page, so
            somebody always contacts the customer before the big day.
          </p>
        </div>
        <div className="flex gap-3">
          <div className="card px-5 py-3 text-center">
            <p className="font-serif text-2xl font-black text-royal-400">{needsAttention.length}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/45">Due now / overdue</p>
          </div>
          <div className="card px-5 py-3 text-center">
            <p className="font-serif text-2xl font-black text-gold-400">{inFirstWindow.length}</p>
            <p className="text-[10px] uppercase tracking-wider text-white/45">In reminder window</p>
          </div>
        </div>
      </div>

      <RemindersClient
        settings={{
          firstReminderDays: settings.firstReminderDays,
          finalReminderDays: settings.finalReminderDays,
          notifyRoles: settings.notifyRoles,
          autoNotify: settings.autoNotify,
          messageTemplate: settings.messageTemplate,
        }}
        needsAttention={needsAttention}
        inFirstWindow={inFirstWindow}
        horizon={horizon}
        userName={user.name}
      />
    </div>
  );
}
