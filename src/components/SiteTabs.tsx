"use client";

import MobileTabBar, { type TabItem } from "./MobileTabBar";
import { Home, ShoppingBag, Scissors, PackageSearch, UserCircle2, LayoutDashboard, Package, Ruler, Heart, Bell } from "lucide-react";

/** Bottom tab bar for the public store, shown on phones only */
export function SiteTabs({ loggedIn }: { loggedIn: boolean }) {
  const tabs: TabItem[] = [
    { href: "/", label: "Home", icon: Home },
    { href: "/shop", label: "Shop", icon: ShoppingBag, match: "/shop" },
    { href: "/custom-order", label: "Custom", icon: Scissors },
    { href: "/track", label: "Track", icon: PackageSearch },
    { href: loggedIn ? "/account" : "/login", label: loggedIn ? "Account" : "Login", icon: UserCircle2 },
  ];
  return <MobileTabBar items={tabs} />;
}

/** Bottom tab bar for the customer portal */
export function PortalTabs({ unread = 0 }: { unread?: number }) {
  const tabs: TabItem[] = [
    { href: "/account", label: "Home", icon: LayoutDashboard },
    { href: "/account/orders", label: "Orders", icon: Package, match: "/account/orders" },
    { href: "/account/measurements", label: "Measure", icon: Ruler },
    { href: "/account/wishlist", label: "Saved", icon: Heart },
    { href: "/account/notifications", label: "Alerts", icon: Bell, badge: unread },
  ];
  return <MobileTabBar items={tabs} hideAbove="md" />;
}
