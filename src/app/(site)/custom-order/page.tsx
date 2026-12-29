import CustomOrderForm from "./CustomOrderForm";
import { COMPANY } from "@/lib/utils";
import BankDetails from "@/components/BankDetails";
import { Crown, Ruler, Sparkles, Truck } from "lucide-react";

export const metadata = { title: "Order A Custom Piece, Bespoke Tailoring" };

export default function CustomOrderPage() {
  return (
    <div className="bg-ink-900">
      <div className="relative border-b border-white/10">
        <div className="absolute inset-0">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/img/senator-white-cap.jpg" alt="" className="h-full w-full object-cover opacity-30" />
          <div className="absolute inset-0 bg-gradient-to-r from-ink-950 via-ink-950/80 to-ink-950/40" />
        </div>
        <div className="container-lux relative py-16">
          <p className="kicker">Bespoke Atelier</p>
          <h1 className="mt-2 max-w-2xl font-serif text-4xl font-black leading-tight text-ivory sm:text-5xl">
            Commission A <span className="gold-text">Masterpiece</span>
          </h1>
          <p className="mt-4 max-w-xl text-sm leading-relaxed text-white/60">
            Tell us the piece, the occasion and your measurements, our master tailors handle the rest. Quotation confirmed within 24 hours. Production stages visible from your dashboard.
          </p>
          <div className="mt-6 flex flex-wrap gap-x-7 gap-y-2 text-xs text-white/55">
            <span className="flex items-center gap-1.5"><Crown size={14} className="text-gold-400" /> 21-day standard cycle</span>
            <span className="flex items-center gap-1.5"><Ruler size={14} className="text-gold-400" /> Free professional measuring</span>
            <span className="flex items-center gap-1.5"><Sparkles size={14} className="text-gold-400" /> Hand embroidery</span>
            <span className="flex items-center gap-1.5"><Truck size={14} className="text-gold-400" /> Nationwide delivery</span>
          </div>
        </div>
      </div>

      <div className="container-lux grid gap-10 py-12 lg:grid-cols-3">
        <div className="lg:col-span-2"><CustomOrderForm /></div>
        <div className="space-y-5">
          <div className="card p-6">
            <h3 className="font-serif text-lg font-bold text-ivory">How Pricing Works</h3>
            <ul className="mt-4 space-y-3 text-sm text-white/60">
              <li className="flex justify-between"><span>Senator Suit (custom)</span><span className="text-gold-400">from ₦95,000</span></li>
              <li className="flex justify-between"><span>Kaftan (custom)</span><span className="text-gold-400">from ₦78,000</span></li>
              <li className="flex justify-between"><span>Boubou (custom)</span><span className="text-gold-400">from ₦125,000</span></li>
              <li className="flex justify-between"><span>Agbada (custom)</span><span className="text-gold-400">from ₦250,000</span></li>
              <li className="flex justify-between"><span>Gown (custom)</span><span className="text-gold-400">from ₦220,000</span></li>
            </ul>
            <p className="mt-4 border-t border-white/10 pt-3 text-xs leading-relaxed text-white/45">
              Final quotation depends on fabric, embroidery density and express timelines. Express service (+35%) guarantees a 12-day cycle.
            </p>
          </div>
          <div className="card p-6">
            <h3 className="font-serif text-lg font-bold text-ivory">Prefer WhatsApp?</h3>
            <p className="mt-2 text-sm leading-relaxed text-white/55">Send us your reference photos directly and our style consultant will guide the same process.</p>
            <p className="mt-3 font-mono text-sm text-gold-400">{COMPANY.whatsapp}</p>
          </div>
          <div className="card p-6">
            <BankDetails compact />
            <p className="mt-3 text-xs leading-relaxed text-white/45">Part payment secures your slot once the quotation is confirmed; the balance is due before delivery.</p>
          </div>
          <div className="card p-6">
            <h3 className="font-serif text-lg font-bold text-ivory">Our Promise</h3>
            <p className="mt-2 font-serif text-sm italic leading-relaxed text-gold-300">&ldquo;God Is The Great Designer&rdquo;</p>
            <p className="mt-2 text-sm leading-relaxed text-white/55">Every bespoke piece is finished, pressed and quality-checked before it leaves the atelier, or we remake it, free.</p>
          </div>
        </div>
      </div>
    </div>
  );
}
