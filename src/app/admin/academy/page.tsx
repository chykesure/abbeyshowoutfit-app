import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { formatNaira, formatDate } from "@/lib/utils";
import { loadAcademySettings } from "@/lib/academy";
import { EmptyState } from "@/components/ui";
import { GraduationCap } from "lucide-react";
import { NewEventButton, EditEventButton, RegistrationControls } from "./AcademyControls";
import AcademySettingsForm from "./AcademySettingsForm";

export const dynamic = "force-dynamic";
export const metadata = { title: "Academy Management" };

export default async function AdminAcademy() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "academy")) return <EmptyState title="Access restricted" />;

  const events = await db.academyEvent.findMany({ include: { registrations: true }, orderBy: { startDate: "asc" } });
  const settings = await loadAcademySettings();
  const totalRevenue = events.reduce((s, e) => s + e.registrations.filter((r) => r.paid).length * e.fee, 0);
  const totalRegs = events.reduce((s, e) => s + e.registrations.length, 0);

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <p className="kicker">Seminars, Workshops & Courses</p>
          <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Academy <span className="gold-text">Management</span></h1>
        </div>
        <div className="flex gap-3 text-sm">
          <span className="card px-4 py-2">{totalRegs} registrations</span>
          <span className="card px-4 py-2">Fees collected: <span className="font-bold text-gold-400">{formatNaira(totalRevenue)}</span></span>
          <NewEventButton />
        </div>
      </div>

      <AcademySettingsForm settings={{
        kicker: settings.kicker, heroTitle: settings.heroTitle, heroBody: settings.heroBody,
        heroImage: settings.heroImage, statsLine: settings.statsLine,
        scholarshipsTitle: settings.scholarshipsTitle, scholarshipsBody: settings.scholarshipsBody,
        ctaTitle: settings.ctaTitle, ctaBody: settings.ctaBody,
      }} />

      <div className="mt-8">
        <h2 className="font-serif text-lg font-bold text-ivory">Seminars, Workshops & Courses</h2>
        <p className="mt-1 text-xs text-white/45">Each event below publishes straight to the public academy page, with its photo, fee and seats.</p>
      </div>

      <div className="mt-4 space-y-5">
        {events.map((e) => (
          <div key={e.id} className="card p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="badge bg-gold-500/15 text-gold-300">{e.type}</span>
                  <span className="badge bg-ink-700 text-white/55">{e.mode}</span>
                </div>
                <h2 className="mt-2 font-serif text-lg font-bold text-ivory">{e.title}</h2>
                <p className="mt-1 text-xs text-white/45">{formatDate(e.startDate)} · {e.location} · {e.facilitator}</p>
              </div>
              <div className="text-right">
                <p className="font-serif text-xl font-bold text-gold-400">{e.fee === 0 ? "Free" : formatNaira(e.fee)}</p>
                <p className="text-[11px] text-white/45">{e.registrations.length}/{e.capacity} seats taken</p>
                <div className="mt-2"><EditEventButton event={{ id: e.id, title: e.title, type: e.type, mode: e.mode, description: e.description, facilitator: e.facilitator, fee: e.fee, capacity: e.capacity, startDate: String(e.startDate), endDate: e.endDate ? String(e.endDate) : null, location: e.location, active: e.active, image: e.image }} /></div>
              </div>
            </div>

            <div className="mt-4 overflow-x-auto border-t border-white/10 pt-4">
              {e.registrations.length === 0 ? (
                <p className="text-sm text-white/40">No registrations yet.</p>
              ) : (
                <table className="table-lux">
                  <thead><tr><th>Participant</th><th>Contact</th><th>Payment</th><th>Status</th><th>Registered</th><th></th></tr></thead>
                  <tbody>
                    {e.registrations.map((r) => (
                      <tr key={r.id}>
                        <td className="text-ivory/85">{r.name}</td>
                        <td className="text-white/50">{r.email}<br />{r.phone}</td>
                        <td><span className={`badge ${r.paid ? "bg-gold-500/15 text-gold-300" : "bg-royal-500/15 text-royal-400"}`}>{r.paid ? "Paid" : "Unpaid"}</span></td>
                        <td className="text-white/55">{r.status}</td>
                        <td className="text-white/45">{formatDate(r.createdAt)}</td>
                        <td>
                          <div className="flex justify-end">
                            <RegistrationControls reg={{ id: r.id, name: r.name, email: r.email, phone: r.phone, paid: r.paid, status: r.status }} />
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
