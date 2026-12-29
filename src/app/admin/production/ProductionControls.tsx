"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, ArrowRightCircle } from "lucide-react";

export function AdvanceStageButton({ taskId }: { taskId: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const advance = async () => {
    setBusy(true);
    await fetch(`/api/production/${taskId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action: "advance" }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <button onClick={advance} disabled={busy} className="btn-gold btn-sm" title="Advance to next stage">
      {busy ? <Loader2 size={12} className="animate-spin" /> : <><ArrowRightCircle size={12} /> Advance</>}
    </button>
  );
}

export function TaskStatusButton({ taskId, status }: { taskId: string; status: string }) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const next = status === "PENDING" ? "IN_PROGRESS" : "COMPLETED";
  const label = status === "PENDING" ? "Start" : "Mark Done";

  const update = async () => {
    setBusy(true);
    await fetch(`/api/production/${taskId}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status: next }),
    });
    setBusy(false);
    router.refresh();
  };

  return (
    <button onClick={update} disabled={busy} className={next === "COMPLETED" ? "btn-gold btn-sm" : "btn-ghost btn-sm"}>
      {busy ? <Loader2 size={12} className="animate-spin" /> : label}
    </button>
  );
}
