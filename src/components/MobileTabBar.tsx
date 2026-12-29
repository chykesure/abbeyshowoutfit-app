"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cx } from "@/lib/utils";

export type TabItem = {
  href: string;
  label: string;
  icon: React.ElementType;
  /** show a small numeric bubble (e.g. unread notifications) */
  badge?: number;
  /** highlight when the path starts with this prefix (defaults to exact match) */
  match?: string;
};

/**
 * Fixed bottom tab navigation for phones — the signature "this app is truly
 * mobile" affordance. Hidden on desktop (`lg:hidden`, or `md:hidden` in the
 * compact customer portal where the desktop nav appears earlier).
 */
export default function MobileTabBar({ items, hideAbove = "lg" }: { items: TabItem[]; hideAbove?: "md" | "lg" }) {
  const pathname = usePathname();
  const hiddenCls = hideAbove === "md" ? "md:hidden" : "lg:hidden";

  return (
    <nav
      aria-label="Mobile navigation"
      className={cx(
        "fixed inset-x-0 bottom-0 z-50 border-t border-gold-500/20 bg-ink-950/95 backdrop-blur-xl",
        hiddenCls,
      )}
      style={{ paddingBottom: "max(env(safe-area-inset-bottom), 4px)" }}
    >
      <div className="mx-auto flex max-w-xl items-stretch justify-around">
        {items.map((t) => {
          const active = t.match ? pathname.startsWith(t.match) : pathname === t.href;
          return (
            <Link
              key={t.href}
              href={t.href}
              aria-current={active ? "page" : undefined}
              className={cx(
                "relative flex min-w-0 flex-1 flex-col items-center gap-1 px-1 pb-1.5 pt-2 text-[10px] font-semibold uppercase tracking-wide transition-colors",
                active ? "text-gold-400" : "text-white/45 active:text-gold-300",
              )}
            >
              {active && <span className="absolute top-0 h-0.5 w-9 rounded-full bg-gold-400" />}
              <span className="relative">
                <t.icon size={20} strokeWidth={active ? 2.2 : 1.8} />
                {!!t.badge && t.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-royal-500 px-1 text-[9px] font-bold text-white">
                    {t.badge > 9 ? "9+" : t.badge}
                  </span>
                )}
              </span>
              <span className="max-w-full truncate">{t.label}</span>
            </Link>
          );
        })}
      </div>
    </nav>
  );
}

/** Spacer so page footers are never hidden behind the fixed tab bar */
export function TabBarSpacer({ hideAbove = "lg" }: { hideAbove?: "md" | "lg" }) {
  return <div className={hideAbove === "md" ? "h-16 md:hidden" : "h-16 lg:hidden"} aria-hidden />;
}
