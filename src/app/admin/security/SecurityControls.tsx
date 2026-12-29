"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { RefreshCcw, Trash2, Loader2 } from "lucide-react";

/** Refresh + housekeeping buttons for the Security Watch monitor. */
export default function SecurityControls() {
  const router = useRouter();
  const [busy, setBusy] = useState<"refresh" | "purge" | null>(null);
  const [note, setNote] = useState<string | null>(null);

  async function purge() {
    if (!confirm("Delete security events older than 30 days? Critical lockout events are always kept.")) return;
    setBusy("purge");
    setNote(null);
    try {
      const res = await fetch("/api/admin/security?olderThanDays=30", { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Cleanup failed");
      setNote(`${data.deleted} old event(s) cleared.`);
      router.refresh();
    } catch (e) {
      setNote(e instanceof Error ? e.message : "Cleanup failed");
    } finally {
      setBusy(null);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button onClick={() => { setBusy("refresh"); router.refresh(); setTimeout(() => setBusy(null), 600); }} className="btn-dark btn-sm" disabled={busy !== null}>
        {busy === "refresh" ? <Loader2 size={13} className="animate-spin" /> : <RefreshCcw size={13} />} Refresh Now
      </button>
      <button onClick={purge} className="btn-dark btn-sm" disabled={busy !== null}>
        {busy === "purge" ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />} Clear Events Older Than 30 Days
      </button>
      {note && <span className="text-xs text-white/50">{note}</span>}
    </div>
  );
}
