import { db } from "@/lib/db";
import ContactForm from "./ContactForm";
import { COMPANY } from "@/lib/utils";
import { Phone, Mail, MapPin, Clock, MessageCircle, Globe } from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Contact & Branches" };

export default async function ContactPage() {
  const branches = await db.branch.findMany({ where: { active: true }, orderBy: { isHeadQuarter: "desc" } });

  return (
    <div className="bg-ink-900">
      <div className="border-b border-white/10 bg-ink-950 py-14 pattern-bg">
        <div className="container-lux text-center">
          <p className="kicker">Reach The House</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ivory">We Are <span className="gold-text">At Your Service</span></h1>
        </div>
      </div>

      <div className="container-lux grid gap-10 py-12 lg:grid-cols-3">
        <div className="lg:col-span-2">
          <h2 className="font-serif text-2xl font-bold text-ivory">Send An Enquiry</h2>
          <p className="mt-2 text-sm text-white/55">Bulk orders, corporate outfits, media and partnerships, or anything at all.</p>
          <div className="mt-6"><ContactForm /></div>
        </div>

        <div className="space-y-6">
          <div className="card p-6">
            <h3 className="font-serif text-lg font-bold text-ivory">Direct Lines</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/65">
              <li className="flex items-center gap-3"><Phone size={16} className="text-gold-400" /> {COMPANY.phone}</li>
              <li className="flex items-center gap-3">
                <MessageCircle size={16} className="text-gold-400" />
                <span>WhatsApp:&nbsp;<a href={COMPANY.socials.whatsapp} target="_blank" rel="noopener noreferrer" className="text-gold-300 hover:text-gold-200">{COMPANY.whatsapp}</a></span>
              </li>
              <li className="flex items-center gap-3"><Mail size={16} className="text-gold-400" /> {COMPANY.email}</li>
              <li className="flex items-center gap-3"><Clock size={16} className="text-gold-400" /> Monday to Saturday, 9:00am to 7:00pm</li>
            </ul>
            <div className="mt-5 border-t border-white/10 pt-4">
              <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.2em] text-gold-500"><Globe size={13} /> Follow The House</p>
              <ul className="mt-3 space-y-2 text-sm text-white/65">
                <li><a href={COMPANY.socials.facebook} target="_blank" rel="noopener noreferrer" className="transition hover:text-gold-400">Facebook, Abbeyshowoutfit</a></li>
                <li><a href={COMPANY.socials.instagram} target="_blank" rel="noopener noreferrer" className="transition hover:text-gold-400">Instagram, Abbeyshow Outfits</a></li>
                <li><a href={COMPANY.socials.tiktok} target="_blank" rel="noopener noreferrer" className="transition hover:text-gold-400">TikTok, @abbeyshow.outfit</a></li>
              </ul>
            </div>
          </div>
          {branches.map((b) => (
            <div key={b.id} className="card p-6">
              <div className="flex items-center justify-between">
                <h3 className="font-serif text-lg font-bold text-ivory">{b.name}</h3>
                {b.isHeadQuarter && <span className="badge bg-gold-500/15 text-gold-300">HQ</span>}
              </div>
              <p className="mt-2 flex items-start gap-2 text-sm text-white/55"><MapPin size={15} className="mt-0.5 shrink-0 text-gold-500" /> {b.address}, {b.city}</p>
              <p className="mt-2 flex items-center gap-2 text-sm text-white/55"><Phone size={15} className="text-gold-500" /> {b.phone}</p>
              <p className="mt-2 text-xs text-white/40">{b.city}, {b.state} · {b.country}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
