"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { cx } from "@/lib/utils";
import { LayoutDashboard, Package, Ruler, Bell, LogOut, Heart } from "lucide-react";

const LINKS = [
  { href: "/account", label: "Dashboard", icon: LayoutDashboard },
  { href: "/account/orders", label: "My Orders", icon: Package },
  { href: "/account/measurements", label: "Measurements", icon: Ruler },
  { href: "/account/wishlist", label: "Wishlist", icon: Heart },
  { href: "/account/notifications", label: "Notifications", icon: Bell },
];

export default function PortalNav({ userName }: { userName: string }) {
  const pathname = usePathname();
  const router = useRouter();

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  return (
    <div className="flex items-center gap-2">
      <nav className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href}
            className={cx("flex items-center gap-1.5 rounded-lg px-3 py-2 text-xs font-medium uppercase tracking-wider transition", pathname === l.href ? "bg-gold-500/15 text-gold-300" : "text-white/55 hover:text-gold-400")}>
            <l.icon size={14} /> {l.label}
          </Link>
        ))}
      </nav>
      <span className="hidden items-center gap-2 border-l border-white/10 pl-3 text-sm text-white/70 lg:flex">
        Hi, <span className="font-semibold text-gold-300">{userName.split(" ")[0]}</span>
      </span>
      <button onClick={logout} className="rounded-lg border border-white/10 bg-ink-800 p-2.5 text-white/60 transition hover:border-royal-500/50 hover:text-royal-400" title="Sign out">
        <LogOut size={15} />
      </button>
    </div>
  );
}
