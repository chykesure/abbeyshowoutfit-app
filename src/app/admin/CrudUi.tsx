"use client";

// Shared building blocks for the admin "edit button on every table" rollout.

import { useEffect } from "react";
import { X } from "lucide-react";
import { cx } from "@/lib/utils";

export function Modal({ open, onClose, title, children, wide }: { open: boolean; onClose: () => void; title: string; children: React.ReactNode; wide?: boolean }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") onClose(); };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] flex items-center justify-center p-4">
      <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={onClose} />
      <div className={cx("relative max-h-[88vh] w-full overflow-y-auto rounded-2xl border border-gold-500/25 bg-ink-900 p-6 shadow-gold", wide ? "max-w-2xl" : "max-w-lg")}>
        <div className="mb-4 flex items-center justify-between">
          <h3 className="font-serif text-lg font-bold text-ivory">{title}</h3>
          <button onClick={onClose} className="rounded-lg p-1.5 text-white/50 transition hover:bg-white/10 hover:text-ivory" aria-label="Close"><X size={16} /></button>
        </div>
        {children}
      </div>
    </div>
  );
}

export function EditBtn({ onClick, label = "Edit" }: { onClick: () => void; label?: string }) {
  return (
    <button onClick={onClick} className="badge border border-gold-500/40 bg-gold-500/10 text-gold-300 transition hover:bg-gold-500/20">
      {label}
    </button>
  );
}

export function SaveBar({ busy, msg, onSave, saveLabel = "Save changes" }: { busy: boolean; msg: string | null; onSave: () => void; saveLabel?: string }) {
  return (
    <div className="mt-5 flex items-center gap-3">
      <button onClick={onSave} disabled={busy} className="btn-gold btn-sm inline-flex items-center gap-1.5 disabled:opacity-40">
        {busy ? "Saving…" : saveLabel}
      </button>
      {msg && <span className={cx("text-xs", msg.startsWith("Saved") ? "text-emerald-400" : "text-royal-400")}>{msg}</span>}
    </div>
  );
}

export function useCrud(onDone: () => void) {
  return async (
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    body?: unknown
  ): Promise<string> => {
    const res = await fetch(url, {
      method,
      headers: body ? { "Content-Type": "application/json" } : undefined,
      body: body ? JSON.stringify(body) : undefined,
    });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) throw new Error(data.error || "Request failed");
    onDone();
    return "Saved successfully";
  };
}
