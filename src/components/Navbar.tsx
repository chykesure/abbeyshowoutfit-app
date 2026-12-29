"use client";

import Link from "next/link";
import { useState } from "react";
import { usePathname } from "next/navigation";
import { ShoppingBag, Menu, X, PackageSearch, UserCircle2 } from "lucide-react";
import { useCart } from "./CartContext";
import { cx } from "@/lib/utils";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/shop", label: "Shop" },
  { href: "/lookbook", label: "Lookbook" },
  { href: "/custom-order", label: "Custom Order" },
  { href: "/asoebi", label: "Aso-Ebi" },
  { href: "/appointments", label: "Book Visit" },
  { href: "/blog", label: "Journal" },
  { href: "/about", label: "About" },
];

export default function Navbar({ userName }: { userName?: string | null }) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const { count, setOpen } = useCart();
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/90 backdrop-blur-xl">
      {/* top ribbon */}
      <div className="ribbon-shimmer bg-gradient-to-r from-royal-700 via-royal-600 to-royal-700 py-1.5 text-center text-[11px] font-medium tracking-wide text-white/90">
        God Is The Great Designer · Bespoke Excellence Since 2011 · Ilesa, Osun State
      </div>
      <div className="container-lux flex h-16 items-center justify-between gap-4">
        <Link href="/" className="flex items-center gap-3">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abbeyshowoutfit" className="h-11 w-auto rounded-md" />
          <span className="hidden font-serif text-lg font-bold tracking-wide text-ivory sm:block">
            ABBEYSHOW<span className="text-gold-400">OUTFIT</span>
          </span>
        </Link>

        <nav className="hidden items-center gap-6 lg:flex">
          {LINKS.map((l) => (
            <Link key={l.href} href={l.href} className={cx("nav-link", pathname === l.href && "text-gold-400")}>
              {l.label}
            </Link>
          ))}
        </nav>

        <div className="flex items-center gap-2.5">
          <Link href="/track" className="btn-ghost btn-sm hidden md:inline-flex">
            <PackageSearch size={14} /> Track Order
          </Link>
          <button onClick={() => setOpen(true)} className="relative rounded-lg border border-white/10 bg-ink-800 p-2.5 text-ivory transition hover:border-gold-500/50" aria-label="Open cart">
            <ShoppingBag size={17} />
            {count > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-royal-500 px-1 text-[10px] font-bold text-white">
                {count}
              </span>
            )}
          </button>
          <Link href={userName ? "/account" : "/login"} className="btn-gold btn-sm hidden md:inline-flex">
            <UserCircle2 size={14} /> {userName ? "My Account" : "Login"}
          </Link>
          <button className="rounded-lg border border-white/10 bg-ink-800 p-2.5 lg:hidden" onClick={() => setMobileOpen(!mobileOpen)} aria-label="Menu">
            {mobileOpen ? <X size={17} /> : <Menu size={17} />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-ink-950 lg:hidden">
          <nav className="container-lux flex flex-col py-3">
            {LINKS.map((l) => (
              <Link key={l.href} href={l.href} onClick={() => setMobileOpen(false)} className="border-b border-white/5 py-3 text-sm uppercase tracking-wider text-ivory/80">
                {l.label}
              </Link>
            ))}
            <Link href="/track" onClick={() => setMobileOpen(false)} className="border-b border-white/5 py-3 text-sm uppercase tracking-wider text-gold-400">
              Track My Order
            </Link>
            <Link href={userName ? "/account" : "/login"} onClick={() => setMobileOpen(false)} className="py-3 text-sm uppercase tracking-wider text-gold-400">
              {userName ? "My Account" : "Login / Register"}
            </Link>
          </nav>
        </div>
      )}
    </header>
  );
}
