import { db } from "@/lib/db";
import { formatNaira } from "@/lib/utils";
import { loadAcademySettings } from "@/lib/academy";
import AcademyRegister from "./AcademyRegister";
import { GraduationCap, Calendar, MapPin, Users } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Abbeyshow Fashion Academy, Courses, Seminars & Workshops" };

export default async function AcademyPage() {
  // page copy is fully admin-defined from the dashboard (Academy Management → Website Page Content)
  const settings = await loadAcademySettings();
  const events = await db.academyEvent.findMany({ where: { active: true }, orderBy: { startDate: "asc" }, include: { registrations: true } });

  return (
    <div className="bg-ink-900">
      <div className="relative border-b border-white/10">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={settings.heroImage || "/img/shirt-coral-plaid.jpg"}
            alt=""
            className="h-full w-full object-cover object-top opacity-30"
          />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/85 to-ink-950/40" />
        </div>
        <div className="container-lux relative py-16">
          <p className="kicker">{settings.kicker}</p>
          <h1 className="mt-2 max-w-2xl font-serif text-4xl font-black leading-tight text-ivory sm:text-5xl">
            {settings.heroTitle.split("|").length > 1 ? (
              <>
                {settings.heroTitle.split("|")[0]}{" "}
                <span className="gold-text">{settings.heroTitle.split("|").slice(1).join("|").trim()}</span>
              </>
            ) : (
              settings.heroTitle
            )}
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
            {settings.heroBody}
          </p>
          {settings.statsLine && (
            <p className="mt-6 inline-flex flex-wrap items-center gap-x-3 gap-y-1 rounded-full border border-gold-500/25 bg-ink-950/70 px-5 py-2.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-gold-300 backdrop-blur">
              {settings.statsLine.split("·").map((part, i) => (
                <span key={i} className="flex items-center gap-3">
                  {i > 0 && <span className="text-white/25">·</span>}
                  {part.trim()}
                </span>
              ))}
            </p>
          )}
        </div>
      </div>

      <div className="container-lux py-12">
        <div className="grid gap-6 md:grid-cols-3">
          {events.map((e) => {
            const seatsLeft = Math.max(0, e.capacity - e.registrations.length);
            return (
              <div key={e.id} className="card-hover flex flex-col overflow-hidden">
                {e.image && (
                  <div className="relative h-44 w-full overflow-hidden">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={e.image} alt={e.title} className="h-full w-full object-cover object-top" />
                  </div>
                )}
                <div className="flex flex-1 flex-col p-6">
                  <div className="flex items-center justify-between">
                    <span className="badge bg-gold-500/15 text-gold-300">{e.type}</span>
                    <span className="badge bg-ink-700 text-white/60">{e.mode}</span>
                  </div>
                  <h2 className="mt-4 flex-1 font-serif text-xl font-bold leading-snug text-ivory">{e.title}</h2>
                  <p className="mt-2 text-sm leading-relaxed text-white/55">{e.description}</p>
                  <div className="mt-4 space-y-2 border-t border-white/10 pt-4 text-xs text-white/55">
                    <p className="flex items-center gap-2"><Calendar size={14} className="text-gold-400" /> {new Date(e.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" })}{e.endDate ? `, ${new Date(e.endDate).toLocaleDateString("en-GB", { day: "numeric", month: "long" })}` : ""}</p>
                    <p className="flex items-center gap-2"><MapPin size={14} className="text-gold-400" /> {e.location}</p>
                    <p className="flex items-center gap-2"><GraduationCap size={14} className="text-gold-400" /> {e.facilitator}</p>
                    <p className="flex items-center gap-2"><Users size={14} className="text-gold-400" /> {seatsLeft} of {e.capacity} seats left</p>
                  </div>
                  <div className="mt-5 flex items-center justify-between border-t border-white/10 pt-4">
                    <div>
                      <p className="font-serif text-xl font-bold text-gold-400">{e.fee === 0 ? "Free" : formatNaira(e.fee)}</p>
                      {e.fee > 0 && <p className="text-[11px] text-white/40">per participant</p>}
                    </div>
                    {seatsLeft > 0 && <AcademyRegister eventId={e.id} fee={e.fee} />}
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="card mt-10 p-8">
          <h2 className="font-serif text-2xl font-bold text-ivory">{settings.scholarshipsTitle}</h2>
          <p className="mt-3 max-w-3xl text-sm leading-relaxed text-white/60">
            {settings.scholarshipsBody.split("“").length > 1 ? (
              <>
                {settings.scholarshipsBody.split("“")[0]}
                <span className="font-serif italic text-gold-300">&ldquo;{settings.scholarshipsBody.split("“")[1]}</span>
              </>
            ) : (
              settings.scholarshipsBody
            )}
          </p>
        </div>

        <div className="card mt-6 border-gold-500/30 bg-gold-500/5 p-8 text-center">
          <h2 className="font-serif text-2xl font-bold text-ivory">{settings.ctaTitle}</h2>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-white/60">{settings.ctaBody}</p>
        </div>
      </div>
    </div>
  );
}
