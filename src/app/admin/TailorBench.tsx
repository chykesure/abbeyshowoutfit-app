import Link from "next/link";
import { db } from "@/lib/db";
import { formatDate, cx, STAGE_META, PRODUCTION_STAGES } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import { Scissors, CalendarClock, CheckCircle2, PlayCircle } from "lucide-react";

// Role-tailored dashboard: tailors see ONLY their own bench — assigned jobs,
// deadlines and one-tap stage progress. No revenue, no customer data.
export default async function TailorBench({ userId, name }: { userId: string; name: string }) {
  const tasks = await db.productionTask.findMany({
    where: { tailorId: userId },
    orderBy: [{ status: "desc" }, { deadline: "asc" }],
    include: { order: { select: { orderNo: true, clothingType: true, fabricChoice: true, priority: true, deliveryDate: true } } },
    take: 40,
  });

  const active = tasks.filter((t) => t.status !== "COMPLETED");
  const completed = tasks.length - active.length;
  const dueSoon = active.filter((t) => t.deadline && new Date(t.deadline).getTime() - Date.now() < 3 * 24 * 3600 * 1000);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Production Floor · {name.split(" ")[0]}&apos;s Bench</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">My Work <span className="gold-text">Bench</span></h1>
          <p className="mt-2 text-sm text-white/50">Only your assigned jobs appear here. Mark a stage complete when the needle stops.</p>
        </div>
        <Link href="/admin/production" className="btn-ghost px-5 py-2.5 text-sm">Open production board</Link>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Jobs on my bench", String(active.length), "not yet completed"],
          ["Due within 3 days", String(dueSoon.length), "prioritise these"],
          ["Completed lifetime", String(completed), "stages finished"],
        ].map(([l, v, s]) => (
          <div key={l} className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-ivory">{v}</p>
            <p className="text-xs text-white/40">{s}</p>
          </div>
        ))}
      </div>

      {tasks.length === 0 ? (
        <div className="mt-8"><EmptyState icon={<Scissors size={30} className="text-gold-500/60" />} title="No jobs assigned to you yet" hint="When the production manager assigns you a job it appears here instantly." /></div>
      ) : (
        <div className="mt-8 space-y-4">
          {tasks.map((t) => {
            const stageIdx = PRODUCTION_STAGES.indexOf(t.stage as (typeof PRODUCTION_STAGES)[number]);
            const late = !!t.deadline && new Date(t.deadline) < new Date() && t.status !== "COMPLETED";
            return (
              <div key={t.id} className={cx("card p-5", late && !t.status.includes("COMPLETED") && "border-royal-500/40")}>
                <div className="flex flex-wrap items-center gap-3">
                  <span className="font-mono text-xs font-bold text-gold-300">{t.order.orderNo}</span>
                  <span className="font-serif text-base font-bold text-ivory">{t.order.clothingType ?? "Outfit"}</span>
                  <span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider",
                    t.status === "COMPLETED" ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : t.status === "IN_PROGRESS" ? "border-gold-500/40 bg-gold-500/10 text-gold-300" : "border-white/15 text-white/50")}>
                    {t.status.replace("_", " ")}
                  </span>
                  {t.order.priority === "EXPRESS" && (
                    <span className="rounded-full border border-royal-500/40 bg-royal-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-royal-300">Express</span>
                  )}
                  <span className={cx("ml-auto text-xs", late ? "font-semibold text-royal-400" : "text-white/45")}>
                    <CalendarClock size={12} className="mr-1 inline" /> Deadline {formatDate(t.deadline)}
                  </span>
                </div>

                <p className="mt-2 text-xs text-white/50">
                  Stage: {STAGE_META[t.stage]?.label ?? t.stage} · {t.order.fabricChoice ? `Fabric: ${t.order.fabricChoice}` : "Fabric: see order"}
                </p>

                {/* stage rail */}
                <div className="mt-3 flex gap-1.5">
                  {PRODUCTION_STAGES.map((s, i) => (
                    <div key={s} className={cx("h-1.5 flex-1 rounded-full", i < stageIdx ? "bg-gold-400" : i === stageIdx ? "bg-gold-500/60" : "bg-white/10")} />
                  ))}
                </div>

                {t.notes && <p className="mt-2.5 rounded-lg border border-white/10 bg-ink-850 px-3 py-2 text-xs text-white/55">{t.notes}</p>}

                {t.status !== "COMPLETED" && (
                  <p className="mt-3 flex items-center gap-3 text-xs text-white/45">
                    {t.status === "PENDING" ? <><PlayCircle size={14} className="text-gold-400" /> Start on the production board</> : <><CheckCircle2 size={14} className="text-emerald-400" /> Mark the stage complete on the production board when done</>}
                  </p>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
