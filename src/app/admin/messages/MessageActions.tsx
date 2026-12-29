"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, Undo2, Trash2, Loader2 } from "lucide-react";

// Row actions for the website inbox: mark handled, reopen, delete.
export default function MessageActions({ id, handled }: { id: string; handled: boolean }) {
  const router = useRouter();
  const [busy, setBusy] = useState<"handle" | "delete" | null>(null);

  async function setHandled() {
    setBusy("handle");
    await fetch(`/api/contact/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ handled: !handled }),
    });
    setBusy(null);
    router.refresh();
  }

  async function remove() {
    if (!confirm("Delete this message permanently? This cannot be undone.")) return;
    setBusy("delete");
    await fetch(`/api/contact/${id}`, { method: "DELETE" });
    setBusy(null);
    router.refresh();
  }

  return (
    <div className="flex shrink-0 gap-1.5">
      <button
        onClick={setHandled}
        disabled={busy !== null}
        title={handled ? "Reopen (mark unhandled)" : "Mark as handled"}
        className="flex items-center gap-1.5 rounded-md border border-white/10 px-2.5 py-1.5 text-[11px] font-medium text-white/60 transition hover:border-gold-500/50 hover:text-gold-400"
      >
        {busy === "handle" ? <Loader2 size={13} className="animate-spin" /> : handled ? <Undo2 size={13} /> : <Check size={13} />}
        {handled ? "Reopen" : "Handled"}
      </button>
      <button
        onClick={remove}
        disabled={busy !== null}
        title="Delete message"
        className="rounded-md border border-white/10 p-1.5 text-white/50 transition hover:border-royal-500/60 hover:text-royal-400"
      >
        {busy === "delete" ? <Loader2 size={13} className="animate-spin" /> : <Trash2 size={13} />}
      </button>
    </div>
  );
}
