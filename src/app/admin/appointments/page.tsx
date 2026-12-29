import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { EmptyState } from "@/components/ui";
import { CalendarCheck } from "lucide-react";
import AppointmentControls from "./AppointmentControls";

export const dynamic = "force-dynamic";
export const metadata = { title: "Appointments" };

export default async function AdminAppointments() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "customers")) return <EmptyState title="Access restricted" />;

  const [appointments, branches] = await Promise.all([
    db.appointment.findMany({
      orderBy: [{ date: "desc" }],
      include: { customer: { select: { name: true, phone: true, email: true } } },
      take: 200,
    }),
    db.branch.findMany({ select: { id: true, name: true } }),
  ]);
  const branchName = (id: string | null) => branches.find((b) => b.id === id)?.name ?? null;

  const upcoming = appointments.filter((a) => a.status === "SCHEDULED" && new Date(a.date) >= new Date(new Date().setHours(0, 0, 0, 0)));

  return (
    <div>
      <div>
        <p className="kicker">Client Visits</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Appointment <span className="gold-text">Bookings</span> <CalendarCheck size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Fittings, measurements, consultations and virtual video bookings made on the website. Confirm each booking
          on WhatsApp, then mark it completed after the visit.
        </p>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-3">
        {[
          ["Upcoming", String(upcoming.length), "scheduled from today"],
          ["All bookings", String(appointments.length), "lifetime"],
          ["Virtual calls", String(appointments.filter((a) => a.type === "VIRTUAL").length), "diaspora clients"],
        ].map(([l, v, s]) => (
          <div key={l} className="card p-5">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{l}</p>
            <p className="mt-1.5 font-serif text-2xl font-bold text-ivory">{v}</p>
            <p className="text-xs text-white/40">{s}</p>
          </div>
        ))}
      </div>

      {appointments.length === 0 ? (
        <div className="mt-8"><EmptyState title="No bookings yet" hint="Bookings from the website Book Visit page appear here." /></div>
      ) : (
        <AppointmentControls
          appointments={appointments.map((a) => ({
            id: a.id, type: a.type, date: a.date.toISOString(), time: a.time, status: a.status,
            notes: a.notes, branch: branchName(a.branchId),
            customer: { name: a.customer.name, phone: a.customer.phone, email: a.customer.email ?? null },
          }))}
        />
      )}
    </div>
  );
}
