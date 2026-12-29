"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDate, cx } from "@/lib/utils";
import { MessageCircle, CheckCircle2, XCircle, Clock } from "lucide-react";

type Row = {
  id: string; type: string; date: string; time: string | null; status: string;
  notes: string | null; branch: string | null;
  customer: { name: string; phone: string; email: string | null };
};

const TYPE_LABEL: Record<string, string> = {
  FITTING: "Fitting", MEASUREMENT: "Measurement", CONSULTATION: "Consultation",
  VIRTUAL: "Virtual call", DELIVERY: "Delivery / pickup",
};

const STATUS_STYLE: Record<string, string> = {
  SCHEDULED: "border-gold-500/40 bg-gold-500/10 text-gold-300",
  COMPLETED: "border-emerald-500/40 bg-emerald-500/10 text-emerald-300",
  CANCELLED: "border-royal-500/40 bg-royal-500/10 text-royal-400",
};

export default function AppointmentControls({ appointments }: { appointments: Row[] }) {
  const router = useRouter();
  const [msg, setMsg] = useState<string | null>(null);

  const patch = async (id: string, body: Record<string, unknown>) => {
    const res = await fetch(`/api/appointments/${id}`, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    setMsg(res.ok ? "Appointment updated." : "Could not update.");
    if (res.ok) router.refresh();
    setTimeout(() => setMsg(null), 3000);
  };

  return (
    <div className="mt-8">
      {msg && <p className="mb-4 rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2 text-xs text-gold-300">{msg}</p>}
      <div className="card overflow-x-auto p-0">
        <table className="table-lux">
          <thead>
            <tr>
              <th>Date</th><th>Client</th><th>Type</th><th>Branch</th><th>Notes</th><th>Status</th><th className="text-right">Actions</th>
            </tr>
          </thead>
          <tbody>
            {appointments.map((a) => {
              const waText = `Hello ${a.customer.name.split(" ")[0]}, this is Abbeyshowoutfit. Your ${TYPE_LABEL[a.type] ?? a.type.toLowerCase()} appointment on ${formatDate(a.date)}${a.time ? ` at ${a.time}` : ""}${a.branch ? ` (${a.branch})` : ""} is confirmed. We look forward to receiving you.`;
              return (
                <tr key={a.id}>
                  <td className="whitespace-nowrap text-ivory/85">{formatDate(a.date)}{a.time ? <span className="block text-[10px] text-white/40">{a.time}</span> : null}</td>
                  <td>
                    <p className="font-medium text-ivory/85">{a.customer.name}</p>
                    <p className="text-xs text-white/45">{a.customer.phone}</p>
                  </td>
                  <td>
                    <span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", a.type === "VIRTUAL" ? "border-sky-500/40 bg-sky-500/10 text-sky-300" : "border-white/15 text-white/55")}>
                      {TYPE_LABEL[a.type] ?? a.type}
                    </span>
                  </td>
                  <td className="text-xs text-white/55">{a.type === "VIRTUAL" ? "Video call" : a.branch ?? "Either"}</td>
                  <td className="max-w-40 truncate text-xs text-white/45" title={a.notes ?? ""}>{a.notes ?? "-"}</td>
                  <td><span className={cx("rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider", STATUS_STYLE[a.status] ?? "")}>{a.status}</span></td>
                  <td className="text-right">
                    <div className="flex items-center justify-end gap-1.5">
                      <a href={`https://wa.me/${a.customer.phone.replace(/\D/g, "").replace(/^0/, "234")}?text=${encodeURIComponent(waText)}`} target="_blank" rel="noreferrer"
                        className="rounded-lg border border-emerald-500/40 p-1.5 text-emerald-300 transition hover:bg-emerald-500/10" title="Confirm on WhatsApp">
                        <MessageCircle size={14} />
                      </a>
                      {a.status !== "COMPLETED" && (
                        <button onClick={() => patch(a.id, { status: "COMPLETED" })} className="rounded-lg border border-white/10 p-1.5 text-emerald-300 transition hover:border-emerald-500/40" title="Mark completed">
                          <CheckCircle2 size={14} />
                        </button>
                      )}
                      {a.status !== "CANCELLED" && (
                        <button onClick={() => patch(a.id, { status: "CANCELLED" })} className="rounded-lg border border-white/10 p-1.5 text-royal-400 transition hover:border-royal-500/40" title="Cancel">
                          <XCircle size={14} />
                        </button>
                      )}
                      {a.status === "SCHEDULED" && <Clock size={13} className="text-white/20" />}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
