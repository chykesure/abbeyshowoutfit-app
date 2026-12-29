"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState } from "react";
import { PERMISSIONS, type ModuleKey } from "@/lib/permissions";
import { cx, initials, COMPANY } from "@/lib/utils";
import {
  LayoutDashboard, ShoppingCart, Hammer, Users, Package2, Building2, Wallet,
  BarChart3, TrendingUp, UserCog, GraduationCap, Newspaper, ShieldCheck, ShieldAlert, LogOut, Menu, X, ShoppingBag, ExternalLink, BellRing, Bell, DatabaseBackup, Search, Star, Tag, CalendarCheck, PartyPopper, Inbox,
} from "lucide-react";

const NAV: Array<{ key: ModuleKey; href: string; label: string; icon: React.ElementType }> = [
  { key: "dashboard", href: "/admin", label: "Executive Dashboard", icon: LayoutDashboard },
  { key: "orders", href: "/admin/orders", label: "Orders & Sales", icon: ShoppingCart },
  { key: "orders", href: "/admin/asoebi", label: "Aso-Ebi Groups", icon: PartyPopper },
  { key: "production", href: "/admin/production", label: "Production", icon: Hammer },
  { key: "production", href: "/admin/production/reminders", label: "Delivery Reminders", icon: BellRing },
  { key: "customers", href: "/admin/customers", label: "Customers (CRM)", icon: Users },
  { key: "customers", href: "/admin/messages", label: "Website Messages", icon: Inbox },
  { key: "customers", href: "/admin/appointments", label: "Appointments", icon: CalendarCheck },
  { key: "inventory", href: "/admin/inventory", label: "Inventory", icon: Package2 },
  { key: "inventory", href: "/admin/products", label: "Shop Products", icon: ShoppingBag },
  { key: "inventory", href: "/admin/reviews", label: "Review Moderation", icon: Star },
  { key: "branches", href: "/admin/branches", label: "Branches", icon: Building2 },
  { key: "accounting", href: "/admin/expenses", label: "Expenses", icon: Wallet },
  { key: "accounting", href: "/admin/coupons", label: "Discount Codes", icon: Tag },
  { key: "reports", href: "/admin/reports", label: "Reports & Revenue", icon: BarChart3 },
  { key: "staff", href: "/admin/staff", label: "Staff & Roles", icon: UserCog },
  { key: "academy", href: "/admin/academy", label: "Academy", icon: GraduationCap },
  { key: "blog", href: "/admin/blog", label: "Journal", icon: Newspaper },
  { key: "settings", href: "/admin/settings", label: "Permissions", icon: ShieldCheck },
  { key: "data", href: "/admin/data", label: "Data Management", icon: DatabaseBackup },
  { key: "security", href: "/admin/security", label: "Security Watch", icon: ShieldAlert },
];

export default function AdminSidebar({ user, unreadCount = 0, unreadMessages = 0, securityAlerts = 0 }: { user: { name: string; role: string; roleLabel?: string; email: string; avatarColor: string; modules?: ModuleKey[] }; unreadCount?: number; unreadMessages?: number; securityAlerts?: number }) {
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  // dynamic permissions: the session's effective module list (role preset + personal overrides)
  const allowed = user.modules ?? PERMISSIONS[user.role as keyof typeof PERMISSIONS] ?? [];
  const nav = NAV.filter((n) => allowed.includes(n.key));

  const logout = async () => {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/");
    router.refresh();
  };

  const content = (
    <div className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-3 px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.png" alt="Abbeyshowoutfit" className="h-11 w-auto rounded-md" />
        <div>
          <p className="font-serif text-sm font-bold tracking-wide text-ivory">ABBEYSHOW<span className="text-gold-400">OUTFIT</span></p>
          <p className="text-[10px] uppercase tracking-[0.2em] text-gold-500">Command Centre</p>
        </div>
      </Link>
      <div className="gold-divider mx-4" />
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {nav.map((n) => {
          const active = n.href === "/admin" ? pathname === "/admin" : pathname.startsWith(n.href);
          return (
            <Link key={n.href} href={n.href} onClick={() => setOpen(false)}
              className={cx("flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition", active ? "bg-gold-500/15 text-gold-300" : "text-white/55 hover:bg-white/5 hover:text-ivory")}>
              <n.icon size={16} /> {n.label}
              {n.key === "security" && securityAlerts > 0 && (
                <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-royal-500 px-1.5 text-[10px] font-bold text-white">{securityAlerts}</span>
              )}
            </Link>
          );
        })}
        {/* every staff member can search and see alerts, independent of module permissions */}
        <Link href="/admin/search" onClick={() => setOpen(false)}
          className={cx("flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition", pathname === "/admin/search" ? "bg-gold-500/15 text-gold-300" : "text-white/55 hover:bg-white/5 hover:text-ivory")}>
          <Search size={16} /> Global Search
        </Link>
        <Link href="/admin/messages" onClick={() => setOpen(false)}
          className={cx("flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition", pathname.startsWith("/admin/messages") ? "bg-gold-500/15 text-gold-300" : "text-white/55 hover:bg-white/5 hover:text-ivory")}>
          <Inbox size={16} /> Messages
          {unreadMessages > 0 && (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-gold-500 px-1.5 text-[10px] font-bold text-ink-950">{unreadMessages}</span>
          )}
        </Link>
        <Link href="/admin/notifications" onClick={() => setOpen(false)}
          className={cx("flex items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition", pathname === "/admin/notifications" ? "bg-gold-500/15 text-gold-300" : "text-white/55 hover:bg-white/5 hover:text-ivory")}>
          <Bell size={16} /> Notifications
          {unreadCount > 0 && (
            <span className="ml-auto flex h-5 min-w-5 items-center justify-center rounded-full bg-royal-500 px-1.5 text-[10px] font-bold text-white">{unreadCount}</span>
          )}
        </Link>
      </nav>
      <div className="border-t border-white/10 p-4">
        <Link href="/" className="mb-3 flex items-center justify-between rounded-lg border border-gold-500/25 bg-gold-500/5 px-3.5 py-2.5 text-sm font-medium text-gold-300 transition hover:bg-gold-500/15">
          <span className="flex items-center gap-2.5"><ExternalLink size={15} /> View Website</span>
          <span className="text-[10px] uppercase tracking-wider text-white/40">Live store</span>
        </Link>
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full text-xs font-bold text-ink-950" style={{ background: user.avatarColor }}>{initials(user.name)}</div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-semibold text-ivory">{user.name}</p>
            <p className="truncate text-[11px] text-gold-500">{user.roleLabel ?? user.role}</p>
          </div>
          <button onClick={logout} className="rounded-lg p-2 text-white/40 transition hover:text-royal-400" title="Sign out"><LogOut size={15} /></button>
        </div>
        <p className="mt-3 text-center text-[10px] text-white/25">
          Powered by{" "}
          <a href={COMPANY.poweredBy.url} target="_blank" rel="noopener noreferrer" className="text-white/40 underline decoration-white/20 transition hover:text-gold-400">{COMPANY.poweredBy.name}</a>
        </p>
      </div>
    </div>
  );

  return (
    <>
      {/* mobile topbar */}
      <div className="fixed inset-x-0 top-0 z-50 flex h-14 items-center justify-between border-b border-white/10 bg-ink-950/95 px-4 backdrop-blur lg:hidden">
        <span className="font-serif text-sm font-bold text-ivory">ABBEYSHOW <span className="text-gold-400">COMMAND</span></span>
        <button onClick={() => setOpen(true)} className="rounded-lg border border-white/10 bg-ink-800 p-2 text-ivory"><Menu size={16} /></button>
      </div>
      <div className="h-14 lg:hidden" />

      {/* desktop sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-white/10 bg-ink-950 lg:block">{content}</aside>

      {/* mobile drawer */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-black/70" onClick={() => setOpen(false)} />
          <aside className="absolute left-0 top-0 h-full w-72 border-r border-white/10 bg-ink-950">
            <button onClick={() => setOpen(false)} className="absolute right-3 top-4 z-10 rounded-lg p-2 text-white/50"><X size={16} /></button>
            {content}
          </aside>
        </div>
      )}
    </>
  );
}
