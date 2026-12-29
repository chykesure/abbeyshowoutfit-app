import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { getSessionUser } from "@/lib/auth";
import PortalNav from "./PortalNav";
import { PortalTabs } from "@/components/SiteTabs";
import { TabBarSpacer } from "@/components/MobileTabBar";
import Link from "next/link";
import { ShoppingBag } from "lucide-react";

export const dynamic = "force-dynamic";

export default async function AccountLayout({ children }: { children: React.ReactNode }) {
  const user = await getSessionUser();
  if (!user) redirect("/login");
  if (user.role !== "CUSTOMER") redirect("/admin");

  const unread = await db.notification.count({ where: { userId: user.id, read: false } });

  return (
    <div className="flex min-h-screen flex-col bg-ink-900">
      <header className="sticky top-0 z-40 border-b border-white/10 bg-ink-950/90 backdrop-blur-xl">
        <div className="container-lux flex h-16 items-center justify-between">
          <Link href="/" className="flex items-center gap-3">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Abbeyshowoutfit" className="h-10 w-auto rounded-md" />
            <span className="hidden font-serif text-base font-bold text-ivory sm:block">ABBEYSHOW<span className="text-gold-400">OUTFIT</span></span>
          </Link>
          <PortalNav userName={user.name} />
        </div>
      </header>
      <main className="flex-1">
        <div className="container-lux py-6 sm:py-8">{children}</div>
      </main>
      <footer className="border-t border-white/10 py-6 text-center text-xs text-white/35">
        Abbeyshowoutfit Customer Portal · <Link href="/" className="inline-flex items-center gap-1 hover:text-gold-400"><ShoppingBag size={12} /> Back to store</Link>
      </footer>
      <TabBarSpacer hideAbove="md" />
      <PortalTabs unread={unread} />
    </div>
  );
}
