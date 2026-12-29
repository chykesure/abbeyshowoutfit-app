import Link from "next/link";
import { Phone, Mail, MapPin, Facebook, Instagram } from "lucide-react";
import { COMPANY } from "@/lib/utils";

function TikTokIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.57-1.63A4.85 4.85 0 0 1 14.73 2h-3.1v13.67a2.9 2.9 0 1 1-2.9-2.9c.3 0 .6.05.87.13V9.72a6.02 6.02 0 0 0-.87-.06 5.99 5.99 0 1 0 5.99 5.99V8.72a7.86 7.86 0 0 0 4.87 1.68V7.3c-.7 0-1.37-.11-2-.61z" />
    </svg>
  );
}

function WhatsAppIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12.04 2a9.9 9.9 0 0 0-8.42 15.1L2 22l5.05-1.32A9.9 9.9 0 1 0 12.04 2zm0 18.03a8.1 8.1 0 0 1-4.13-1.13l-.3-.18-3 .79.8-2.93-.2-.3a8.12 8.12 0 1 1 6.83 3.75zm4.46-6.08c-.24-.12-1.44-.71-1.66-.79-.22-.08-.38-.12-.55.12-.16.24-.63.79-.77.95-.14.16-.28.18-.53.06a6.65 6.65 0 0 1-3.32-2.9c-.25-.43.25-.4.72-1.33.08-.16.04-.3-.02-.42-.06-.12-.55-1.32-.75-1.81-.2-.48-.4-.41-.55-.42h-.47c-.16 0-.42.06-.65.3-.22.24-.85.83-.85 2.03s.87 2.35.99 2.51c.12.16 1.71 2.62 4.15 3.67.58.25 1.03.4 1.38.51.58.19 1.11.16 1.53.1.47-.07 1.44-.59 1.64-1.16.2-.57.2-1.05.14-1.16-.06-.11-.22-.17-.46-.29z" />
    </svg>
  );
}

export default function Footer() {
  const socials: Array<[string, React.ReactNode, string]> = [
    [COMPANY.socials.instagram, <Instagram size={16} />, "Instagram"],
    [COMPANY.socials.facebook, <Facebook size={16} />, "Facebook"],
    [COMPANY.socials.tiktok, <TikTokIcon size={16} />, "TikTok"],
    [COMPANY.socials.whatsapp, <WhatsAppIcon size={16} />, "WhatsApp"],
  ];
  return (
    <footer className="border-t border-white/10 bg-ink-950">
      <div className="gold-divider" />
      <div className="container-lux grid gap-10 py-14 md:grid-cols-2 lg:grid-cols-4">
        <div>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abbeyshowoutfit" className="mb-4 h-24 w-auto rounded-lg" />
          <p className="font-serif text-xl italic text-gold-400">&ldquo;{COMPANY.tagline}&rdquo;</p>
          <p className="mt-3 max-w-xs text-sm leading-relaxed text-white/50">
            A ready-to-wear and bespoke clothing house established in 2011, a fusion of African and Western style, cut from the finest fabrics with an obsession for fitting.
          </p>
          <div className="mt-4 flex gap-3">
            {socials.map(([href, icon, label]) => (
              <a
                key={label}
                href={href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`Abbeyshowoutfit on ${label}`}
                title={label}
                className="rounded-lg border border-white/10 p-2 text-white/60 transition hover:border-gold-500/50 hover:text-gold-400"
              >
                {icon}
              </a>
            ))}
          </div>
        </div>

        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">Explore</h4>
          <ul className="space-y-2.5 text-sm text-white/60">
            {[
              ["/shop", "Shop Ready-Made"],
              ["/custom-order", "Order Custom Piece"],
              ["/track", "Track My Order"],
              ["/academy", "Fashion Academy"],
              ["/blog", "Style Journal"],
              ["/about", "Our Story"],
            ].map(([href, label]) => (
              <li key={href}>
                <Link href={href} className="transition hover:text-gold-400">{label}</Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">Our Two Branches</h4>
          <ul className="space-y-4 text-sm text-white/60">
            {COMPANY.branches.map((b) => (
              <li key={b.name} className="flex gap-2.5">
                <MapPin size={15} className="mt-0.5 shrink-0 text-gold-500" />
                <span><strong className="text-ivory/85">{b.name}, Ilesa</strong><br />{b.address.replace(", Nigeria", "")}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h4 className="mb-4 text-xs font-semibold uppercase tracking-[0.2em] text-gold-500">Reach The House</h4>
          <ul className="space-y-3 text-sm text-white/60">
            <li className="flex items-center gap-2.5"><Phone size={15} className="text-gold-500" /> {COMPANY.phone}</li>
            <li className="flex items-center gap-2.5"><Mail size={15} className="text-gold-500" /> {COMPANY.email}</li>
          </ul>
          <p className="card mt-5 p-4 text-xs leading-relaxed text-white/55">
            <span className="font-semibold text-gold-400">Payment: </span>
            transfer to <strong className="text-ivory/85">ABBEYSHOW OUTFIT</strong> · Zenith Bank · <strong className="font-mono text-ivory/85">1213661569</strong>. After payment, send your receipt on WhatsApp or by phone and we confirm instantly.
          </p>
        </div>
      </div>
      <div className="border-t border-white/5 py-5 text-center text-xs text-white/35">
        © {new Date().getFullYear()} Abbeyshowoutfit Ltd. All rights reserved. Crafted with excellence in Nigeria.
        <p className="mt-1.5">
          Powered by{" "}
          <a href={COMPANY.poweredBy.url} target="_blank" rel="noopener noreferrer" className="font-medium text-white/50 underline decoration-white/20 underline-offset-2 transition hover:text-gold-400">
            Chyketech IT Solution
          </a>
        </p>
      </div>
    </footer>
  );
}
