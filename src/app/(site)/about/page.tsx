import { COMPANY } from "@/lib/utils";
import { Crown, Target, Eye, Gem, Users, GraduationCap } from "lucide-react";

export const metadata = { title: "Our Story, About Abbeyshowoutfit" };

export default function AboutPage() {
  return (
    <div className="bg-ink-900">
      <div className="relative border-b border-white/10">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/shirt-black-pinstripe.jpg" alt="" className="h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-b from-ink-950/60 to-ink-950" />
        </div>
        <div className="container-lux relative py-20 text-center">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abbeyshowoutfit logo" className="mx-auto h-40 w-auto rounded-xl border border-gold-500/30 shadow-gold" />
          <p className="kicker mt-6">Est. 2011 · Ilesa, Osun State, Nigeria</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ivory sm:text-5xl">The House Of <span className="gold-text">Abbeyshowoutfit</span></h1>
          <p className="mx-auto mt-4 max-w-2xl font-serif text-lg italic text-white/60">&ldquo;{COMPANY.tagline}&rdquo;</p>
        </div>
      </div>

      <div className="container-lux py-16">
        <div className="grid gap-10 lg:grid-cols-2">
          <div className="space-y-6 leading-relaxed text-white/65">
            <div>
              <p className="kicker mb-2">Our Story</p>
              <h2 className="font-serif text-2xl font-bold text-ivory">Born In Ilesa, Worn Across West Africa</h2>
              <p className="mt-4 text-[15px]">
                Abbeyshow Outfit is a ready-to-wear and bespoke clothing brand established in <span className="text-gold-400">2011</span> and founded by <span className="text-gold-400">Prince Adewale Abiodun</span> on one clear aim: to manufacture stylish, good-quality clothes from the finest fabrics, exciting, beautifully designed and excellent in every stitch. From our <span className="text-gold-400">Show Room</span> at Otapete, adjacent to Otapete Church, and our <span className="text-gold-400">Production Office</span> at Oko-Oye, beside the Apostelic Church, both in Ilesa, Osun State, the house has grown into a brand recognized across the country.
              </p>
              <p className="mt-3 text-[15px]">
                Our designs are a fusion of the African and Western style, a coordinated, unique collection of stylish clothes with a contemporary edge. From our signature printed shirts, made in Nigeria and shipped nationwide, to senator sets and hand-finished agbada for festivals, society weddings and boardroom mornings, an Abbeyshow piece is recognized by the discipline of its shoulder, the confidence of its drape, and the patience of its finishing.
              </p>
              <p className="mt-3 text-[15px]">
                We lay emphasis not on fabrics and designs alone, but also on <span className="text-gold-400">fitting</span>. Every commission passes through our signature ritual: fabric verification, pattern drafting from a personal body block, hand embroidery, a 3-point quality check, and the final mirror test. We measure twice, because &ldquo;God Is The Great Designer&rdquo; and we are merely His apprentices with tape measures.
              </p>
            </div>
            <div className="grid gap-5 sm:grid-cols-2">
              <div className="card p-5">
                <Target size={18} className="text-gold-400" />
                <h3 className="mt-2.5 font-semibold text-ivory">Our Mission</h3>
                <p className="mt-1.5 text-sm">To dress Africa, and the world, in garments that honour the body, celebrate the occasion, and outlive the trend.</p>
              </div>
              <div className="card p-5">
                <Eye size={18} className="text-gold-400" />
                <h3 className="mt-2.5 font-semibold text-ivory">Our Vision</h3>
                <p className="mt-1.5 text-sm">A global fashion house rooted in Nigerian craft: an atelier in every major city, an academy in every community we serve.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="relative overflow-hidden rounded-2xl border border-white/10">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/img/senator-white-cap.jpg" alt="Abbeyshowoutfit craftsmanship" className="h-72 w-full object-cover object-top" />
            </div>
            <div className="grid grid-cols-2 gap-5">
              {[
                { icon: Users, v: "2,400+", l: "Clients Dressed" },
                { icon: Gem, v: "18,000+", l: "Garments Delivered" },
                { icon: GraduationCap, v: "400+", l: "Tailors Trained" },
                { icon: Crown, v: "2", l: "Cities Served" },
              ].map((s) => (
                <div key={s.l} className="card p-6 text-center">
                  <s.icon size={20} className="mx-auto text-gold-400" />
                  <p className="mt-3 font-serif text-2xl font-bold text-gold-400">{s.v}</p>
                  <p className="mt-1 text-[11px] uppercase tracking-wider text-white/50">{s.l}</p>
                </div>
              ))}
            </div>
            <div className="card p-6">
              <h3 className="font-serif text-lg font-bold text-ivory">Our Values</h3>
              <ul className="mt-4 space-y-3 text-sm text-white/60">
                {[
                  ["Faith In The Craft", "Our founding creed: excellence as an act of gratitude."],
                  ["Originals Only", "Verified fabrics, honest costing, no counterfeit lace on our cutting table."],
                  ["The Mirror Test", "A garment leaves only when the client would forget they're wearing it."],
                  ["We Grow People", "Every apprentice we train multiplies the craft. The academy is not charity, it is strategy."],
                ].map(([t, d]) => (
                  <li key={t} className="flex gap-3"><span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-gold-400" /><span><strong className="text-ivory/85">{t}</strong>, {d}</span></li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
