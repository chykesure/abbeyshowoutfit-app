import Link from "next/link";
import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { formatDate, STAGE_META, cx } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { AssignTailorSelect } from "../orders/[id]/OrderControls";
import { AdvanceStageButton, TaskStatusButton } from "./ProductionControls";
import { Hammer, BellRing } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Production Board" };

const STAGES = ["CUTTING", "STITCHING", "FINISHING", "QUALITY_CHECK", "READY"];

export default async function ProductionBoard() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "production")) return <EmptyState title="Access restricted" />;

  const tasks = await db.productionTask.findMany({
    where: { status: { not: "COMPLETED" } },
    include: { order: { include: { customer: true, items: true } }, tailor: true },
    orderBy: { createdAt: "desc" },
  });
  const tailors = await db.user.findMany({ where: { role: "TAILOR", active: true }, select: { id: true, name: true } });
  const isTailor = user.role === "TAILOR";
  const visibleTasks = isTailor ? tasks.filter((t) => t.tailorId === user.id) : tasks;

  const overdue = visibleTasks.filter((t) => t.deadline && t.deadline < new Date());

  // deliveries inside the reminder window (due within 3 days or overdue)
  const soon = await db.order.count({
    where: {
      deliveryDate: { lt: new Date(Date.now() + 4 * 86400000) },
      status: { notIn: ["DELIVERED", "CANCELLED"] },
    },
  });

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Atelier Floor</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Production <span className="gold-text">Board</span></h1>
        </div>
        <p className="text-sm text-white/45">{visibleTasks.length} active job(s) {overdue.length > 0 && <span className="text-royal-400">· {overdue.length} past deadline</span>}</p>
      </div>

      {soon > 0 && (
        <Link href="/admin/production/reminders" className="mt-4 flex items-center justify-between rounded-xl border border-gold-500/40 bg-gold-500/10 px-5 py-3.5 transition hover:bg-gold-500/15">
          <span className="flex items-center gap-2.5 text-sm text-gold-300">
            <BellRing size={16} />
            {soon} outfit(s) reach their delivery promise within the next 3 days. The customer must hear from us before the big day.
          </span>
          <span className="text-xs font-bold uppercase tracking-wider text-gold-400">Open Delivery Reminders →</span>
        </Link>
      )}

      {visibleTasks.length === 0 ? (
        <div className="mt-8"><EmptyState icon={<Hammer size={26} />} title="No active production jobs" hint={isTailor ? "When the production manager assigns you a job, it appears here." : "All stages are clear, every active order is completed or not yet staged."} /></div>
      ) : (
        <div className="mt-6 grid gap-4 md:grid-cols-2 xl:grid-cols-5">
          {STAGES.map((stage) => {
            const stageTasks = visibleTasks.filter((t) => t.stage === stage);
            return (
              <div key={stage} className="rounded-xl border border-white/10 bg-ink-950/60 p-3">
                <div className="flex items-center justify-between px-1 pb-2">
                  <h2 className="text-xs font-bold uppercase tracking-wider text-gold-400">{STAGE_META[stage]?.icon} {STAGE_META[stage]?.label ?? stage}</h2>
                  <span className="badge bg-white/10 text-white/50">{stageTasks.length}</span>
                </div>
                <div className="space-y-3">
                  {stageTasks.length === 0 && <p className="px-1 py-6 text-center text-[11px] text-white/25">empty</p>}
                  {stageTasks.map((t) => (
                    <div key={t.id} className={cx("card p-3.5", t.deadline && t.deadline < new Date() ? "border-royal-500/50" : "")}>
                      <Link href={`/admin/orders/${t.orderId}`} className="font-mono text-xs font-bold text-gold-400 hover:text-gold-300">{t.order.orderNo}</Link>
                      <p className="mt-1.5 line-clamp-2 text-xs leading-snug text-ivory/85">{t.order.clothingType ?? t.order.items[0]?.name ?? "Outfit"}</p>
                      <p className="mt-1 text-[11px] text-white/45">{t.order.customer.name}</p>
                      <p className={cx("mt-1 text-[11px]", t.deadline && t.deadline < new Date() ? "font-semibold text-royal-400" : "text-white/40")}>
                        {t.deadline ? `due ${formatDate(t.deadline)}` : "no deadline"}
                      </p>
                      {!isTailor && (
                        <div className="mt-2.5">
                          <AssignTailorSelect taskId={t.id} tailors={tailors} current={t.tailorId} />
                        </div>
                      )}
                      {t.tailor && <p className="mt-1.5 text-[10px] uppercase tracking-wide text-gold-500">Tailor: {t.tailor.name}</p>}
                      <div className="mt-2.5 flex gap-1.5">
                        <TaskStatusButton taskId={t.id} status={t.status} />
                        {!isTailor && stage !== "READY" && <AdvanceStageButton taskId={t.id} />}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
