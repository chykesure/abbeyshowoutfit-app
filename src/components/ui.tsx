import Link from "next/link";
import { cx, initials } from "@/lib/utils";

/** Status pill with consistent visual language */
export function StatusPill({ meta, className }: { meta: { label: string; color: string; bg: string }; className?: string }) {
  return (
    <span className={cx("badge", className)} style={{ color: meta.color, background: meta.bg }}>
      {meta.label}
    </span>
  );
}

export function Progress({ value, className }: { value: number; className?: string }) {
  return (
    <div className={cx("h-2 w-full overflow-hidden rounded-full bg-ink-700", className)}>
      <div
        className="h-full rounded-full bg-gradient-to-r from-gold-600 via-gold-400 to-gold-300 transition-all"
        style={{ width: `${Math.min(100, Math.max(2, value))}%` }}
      />
    </div>
  );
}

export function Avatar({ name, color, size = 36 }: { name: string; color?: string; size?: number }) {
  return (
    <div
      className="flex shrink-0 items-center justify-center rounded-full font-semibold"
      style={{
        width: size,
        height: size,
        fontSize: size * 0.34,
        color: "#0A0A0A",
        background: color || "#D4A017",
      }}
    >
      {initials(name)}
    </div>
  );
}

export function EmptyState({ icon, title, hint }: { icon?: React.ReactNode; title: string; hint?: string }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-white/10 bg-ink-850 px-6 py-14 text-center">
      <div className="mb-3 text-3xl opacity-60">{icon ?? "✦"}</div>
      <p className="font-serif text-lg text-ivory">{title}</p>
      {hint && <p className="mt-1 max-w-sm text-sm text-white/40">{hint}</p>}
    </div>
  );
}

export function StatCard({
  label, value, sub, accent = "#D4A017", icon, href,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  icon?: React.ReactNode;
  /** When set the whole card becomes a link to the module that holds the history */
  href?: string;
}) {
  const body = (
    <>
      <div className="absolute left-0 top-0 h-full w-1" style={{ background: accent }} />
      <div className="flex items-start justify-between">
        <div>
          <p className="text-[11px] font-semibold uppercase tracking-wider text-stone2">{label}</p>
          <p className="mt-2 font-serif text-2xl font-bold text-ivory">{value}</p>
          {sub && <p className="mt-1 text-xs text-white/45">{sub}</p>}
        </div>
        {icon && <div className="rounded-lg p-2.5" style={{ background: `${accent}1f`, color: accent }}>{icon}</div>}
      </div>
      {href && (
        <p className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider transition group-hover:text-gold-300" style={{ color: accent }}>
          View full history →
        </p>
      )}
    </>
  );
  if (href) {
    return (
      <Link href={href} className="card group relative overflow-hidden p-5 transition hover:border-gold-500/40 hover:shadow-gold">
        {body}
      </Link>
    );
  }
  return <div className="card relative overflow-hidden p-5">{body}</div>;
}

/** Category-tinted placeholder for products (no fake photos needed) */
const CATEGORY_TINTS: Record<string, [string, string]> = {
  AGBADA: ["#3d2f0a", "#8c6508"],
  KAFTAN: ["#123032", "#1c5a4d"],
  SENATOR: ["#1a1d29", "#2f3550"],
  GOWN: ["#3d0a1e", "#a50d26"],
  ANKARA_SET: ["#2d1a3d", "#6b3fa0"],
  SUIT: ["#101418", "#2a3540"],
  BOUBOU: ["#0a2733", "#1a5a70"],
  TWO_PIECE: ["#33260a", "#a07020"],
  KIDS: ["#0a2d10", "#2e7d32"],
  ACCESSORIES: ["#2d2d33", "#555560"],
};

export function ProductThumb({
  category, name, image, className,
}: {
  category: string;
  name: string;
  image?: string | null;
  className?: string;
}) {
  if (image) {
    return <img src={image} alt={name} className={cx("object-cover object-top", className)} />;
  }
  const [from, to] = CATEGORY_TINTS[category] ?? ["#1c1c1c", "#333333"];
  return (
    <div
      className={cx("relative flex items-center justify-center overflow-hidden", className)}
      style={{ background: `radial-gradient(circle at 30% 25%, ${to}, ${from} 70%)` }}
    >
      <div
        className="absolute inset-0 opacity-20"
        style={{ backgroundImage: "repeating-linear-gradient(45deg, transparent 0 12px, rgba(212,160,23,0.25) 12px 13px)" }}
      />
      <div className="relative flex flex-col items-center px-4 text-center">
        <span className="font-serif text-5xl font-black text-gold-500/70">{name.charAt(0)}</span>
        <span className="mt-1 text-[10px] font-semibold uppercase tracking-[0.3em] text-gold-300/60">{category}</span>
      </div>
    </div>
  );
}

export function SectionHeading({
  kicker, title, sub, center,
}: {
  kicker: string;
  title: string;
  sub?: string;
  center?: boolean;
}) {
  return (
    <div className={center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}>
      <p className="kicker">{kicker}</p>
      <h2 className="mt-2 font-serif text-3xl font-bold text-ivory sm:text-4xl">{title}</h2>
      {sub && <p className="mt-3 leading-relaxed text-white/55">{sub}</p>}
    </div>
  );
}
