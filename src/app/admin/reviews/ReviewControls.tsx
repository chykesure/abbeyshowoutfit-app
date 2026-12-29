"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate, cx } from "@/lib/utils";
import { Check, EyeOff, Trash2, Star, BadgeCheck } from "lucide-react";

type Row = {
  id: string; product: string; name: string; rating: number; title: string | null;
  content: string; photo: string | null; verifiedBuyer: boolean; approved: boolean; createdAt: string;
};

export default function ReviewControls({ reviews }: { reviews: Row[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  const act = async (method: "PATCH" | "DELETE", body?: Record<string, unknown>) => {
    const res = await fetch("/api/admin/reviews", { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    const data = await res.json().catch(() => ({}));
    setMsg(res.ok ? data.message ?? "Done." : data.error ?? "Action failed.");
    if (res.ok) router.refresh();
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="mt-8">
      {msg && <p className="mb-4 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">{msg}</p>}
      <div className="grid gap-4 md:grid-cols-2">
        {reviews.map((r) => (
          <div key={r.id} className={cx("card p-5", !r.approved && "border-gold-500/30")}>
            <div className="flex flex-wrap items-center gap-2">
              <div className="flex text-gold-400">
                {[1, 2, 3, 4, 5].map((s) => <Star key={s} size={13} fill={s <= r.rating ? "currentColor" : "none"} />)}
              </div>
              {r.verifiedBuyer && (
                <span className="flex items-center gap-1 rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">
                  <BadgeCheck size={11} /> Verified buyer
                </span>
              )}
              <span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", r.approved ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-gold-500/40 bg-gold-500/10 text-gold-300")}>
                {r.approved ? "Live" : "Pending"}
              </span>
              <span className="ml-auto text-[11px] text-white/35">{formatDate(r.createdAt)}</span>
            </div>
            <p className="mt-2.5 text-xs font-semibold uppercase tracking-wider text-gold-500">{r.product}</p>
            {r.title && <p className="mt-1 font-serif font-bold text-ivory">{r.title}</p>}
            <p className="mt-1.5 text-sm leading-relaxed text-white/60">{r.content}</p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <p className="text-[11px] text-white/40">by {r.name}</p>
              <div className="flex gap-1.5">
                <button
                  onClick={() => act("PATCH", { id: r.id, approved: !r.approved })}
                  className={cx("flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs transition", r.approved ? "border-white/10 text-white/55 hover:border-gold-500/40" : "border-emerald-500/40 text-emerald-300 hover:bg-emerald-500/10")}
                >
                  {r.approved ? <><EyeOff size={12} /> Unpublish</> : <><Check size={12} /> Approve</>}
                </button>
                <button
                  onClick={() => { if (window.confirm("Delete this review permanently?")) act("DELETE", { id: r.id }); }}
                  className="flex items-center gap-1.5 rounded-lg border border-royal-500/40 px-3 py-1.5 text-xs text-royal-400 transition hover:bg-royal-500/10"
                >
                  <Trash2 size={12} /> Delete
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
