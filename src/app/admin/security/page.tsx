import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { lockedAccounts } from "@/lib/security";
import { timeAgo, initials } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import SecurityControls from "./SecurityControls";
import {
  ShieldAlert, ShieldCheck, Ban, Timer, LogIn, UserPlus, KeyRound, Fingerprint,
  Lock, Database, Upload, EyeOff, HardHat, CheckCircle2, AlertTriangle,
} from "lucide-react";

export const dynamic = "force-dynamic";
export const metadata = { title: "Security Watch" };

const KIND_META: Record<string, { label: string; icon: React.ElementType }> = {
  LOGIN_FAILED: { label: "Failed sign-in", icon: ShieldAlert },
  LOGIN_LOCKOUT: { label: "Account / address locked", icon: Ban },
  LOGIN_SUCCESS: { label: "Staff sign-in", icon: LogIn },
  RATE_LIMITED: { label: "Rate limited", icon: Timer },
  "2FA_FAIL": { label: "Wrong 2FA code", icon: KeyRound },
  REGISTER: { label: "New customer account", icon: UserPlus },
  PROBE_BLOCKED: { label: "Probe blocked", icon: EyeOff },
};

const SEVERITY_STYLE: Record<string, string> = {
  INFO: "bg-white/10 text-white/55",
  WARNING: "bg-gold-500/15 text-gold-300",
  CRITICAL: "bg-royal-500/20 text-royal-400",
};

export default async function AdminSecurityPage() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "security")) return <EmptyState title="Access restricted" />;

  const since24h = new Date(Date.now() - 24 * 3600 * 1000);
  const [events, failed24h, lockouts24h, throttled24h, staff] = await Promise.all([
    db.securityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 80 }),
    db.securityEvent.count({ where: { kind: "LOGIN_FAILED", createdAt: { gte: since24h } } }),
    db.securityEvent.count({ where: { kind: "LOGIN_LOCKOUT", createdAt: { gte: since24h } } }),
    db.securityEvent.count({ where: { kind: "RATE_LIMITED", createdAt: { gte: since24h } } }),
    db.user.findMany({
      where: { active: true, role: { not: "CUSTOMER" } },
      select: { id: true, name: true, email: true, role: true, twoFactorEnabled: true, avatarColor: true },
      orderBy: { name: "asc" },
    }),
  ]);
  const locked = lockedAccounts();
  const twoFaOn = staff.filter((s) => s.twoFactorEnabled).length;

  const defences: Array<{ label: string; detail: string; on: boolean }> = [
    { label: "Password hashing (bcrypt)", detail: "No password is ever stored in plain text — every staff and customer password is bcrypt-hashed.", on: true },
    { label: "Brute-force lockout", detail: "5 wrong passwords in 15 minutes pauses that account for 15 minutes; 20 failures from one address blocks the address for 30 minutes.", on: true },
    { label: "Rate limiting on public forms", detail: "Contact form, academy registration, reviews, order tracking, sign-in and sign-up are all capped per visitor address.", on: true },
    { label: "Security headers on every page", detail: "nosniff, strict referrer, permissions lockdown and HSTS are served with every response.", on: true },
    { label: "Bot-probe blocker", detail: "WordPress, phpMyAdmin, .env, .git and similar hacker probe paths are silently 404'd before they reach the app.", on: true },
    { label: "Hashed session tokens", detail: "Session cookies are httpOnly and only the SHA-256 hash of each token is stored, so a copied database cannot be replayed.", on: true },
    { label: "Upload validation", detail: "Only JPG / PNG / WebP images under 8MB, renamed to random names — no scripts can be smuggled in as uploads.", on: true },
    { label: "Two-factor authentication", detail: "Any staff member can switch on authenticator-app 2FA from Permissions; 2FA sign-ins survive even a stolen password.", on: twoFaOn > 0 },
  ];

  return (
    <div>
      <p className="kicker">Command Centre Security</p>
      <h1 className="mt-1 font-serif text-3xl font-black text-ivory">Security <span className="gold-text">Watch</span></h1>
      <p className="mt-2 max-w-3xl text-sm text-white/45">
        Live monitoring of everyone trying to break in, and the shields standing in their way. Failed sign-ins, lockouts and throttled abuse all land here the moment they happen, and critical alerts also ring the notifications bell.
      </p>

      {/* threat level cards */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className={`card p-5 ${failed24h > 10 ? "border-royal-500/40" : failed24h > 0 ? "border-gold-500/30" : ""}`}>
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Failed sign-ins, 24h</p>
            <ShieldAlert size={16} className={failed24h > 0 ? "text-gold-400" : "text-white/25"} />
          </div>
          <p className={`mt-2 font-serif text-3xl font-black ${failed24h > 10 ? "text-royal-400" : failed24h > 0 ? "text-gold-400" : "text-ivory"}`}>{failed24h}</p>
          <p className="mt-1 text-[11px] text-white/40">{failed24h > 10 ? "Heavy attack activity — review the feed below" : failed24h > 0 ? "Someone tried wrong passwords — lockout will stop them" : "All quiet in the last 24 hours"}</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Lockouts, 24h</p>
            <Ban size={16} className={lockouts24h > 0 ? "text-royal-400" : "text-white/25"} />
          </div>
          <p className="mt-2 font-serif text-3xl font-black text-ivory">{lockouts24h}</p>
          <p className="mt-1 text-[11px] text-white/40">Accounts or addresses auto-paused after repeated failures</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">Throttled abuse, 24h</p>
            <Timer size={16} className={throttled24h > 0 ? "text-gold-400" : "text-white/25"} />
          </div>
          <p className="mt-2 font-serif text-3xl font-black text-ivory">{throttled24h}</p>
          <p className="mt-1 text-[11px] text-white/40">Sign-in / form floods cut off by rate limiting</p>
        </div>
        <div className="card p-5">
          <div className="flex items-center justify-between">
            <p className="text-xs font-semibold uppercase tracking-wider text-white/40">2FA adoption</p>
            <Fingerprint size={16} className={twoFaOn > 0 ? "text-green-400" : "text-white/25"} />
          </div>
          <p className="mt-2 font-serif text-3xl font-black text-ivory">{twoFaOn}<span className="text-lg text-white/40"> / {staff.length}</span></p>
          <p className="mt-1 text-[11px] text-white/40">Staff accounts protected with authenticator 2FA</p>
        </div>
      </div>

      {/* active lockouts */}
      {locked.length > 0 && (
        <div className="card mt-4 border-royal-500/40 p-5">
          <p className="flex items-center gap-2 text-sm font-bold text-royal-400"><Lock size={15} /> Paused right now ({locked.length})</p>
          <div className="mt-3 flex flex-wrap gap-2">
            {locked.map((l) => (
              <span key={l.key} className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-1.5 text-xs text-white/70">
                {l.key.startsWith("ip:") ? `Address ${l.key.slice(3)}` : l.key} · until {timeAgo(l.until).replace(" ago", " from now")}
              </span>
            ))}
          </div>
        </div>
      )}

      <div className="mt-6"><SecurityControls /></div>

      <div className="mt-4 grid gap-4 xl:grid-cols-5">
        {/* event feed */}
        <div className="card xl:col-span-3">
          <div className="flex items-center justify-between border-b border-white/10 px-5 py-4">
            <h2 className="font-serif text-lg font-bold text-ivory">Live Security Feed</h2>
            <span className="badge bg-white/10 text-white/55">latest {events.length}</span>
          </div>
          <div className="max-h-[560px] divide-y divide-white/5 overflow-y-auto">
            {events.length === 0 ? (
              <p className="px-5 py-10 text-center text-sm text-white/40">No security events yet. Once customers or attackers start hitting the site, every notable attempt is recorded here.</p>
            ) : (
              events.map((e) => {
                const meta = KIND_META[e.kind] ?? { label: e.kind, icon: ShieldAlert };
                const Icon = meta.icon;
                return (
                  <div key={e.id} className="flex items-start gap-3 px-5 py-3.5">
                    <span className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${e.severity === "CRITICAL" ? "bg-royal-500/15 text-royal-400" : e.severity === "WARNING" ? "bg-gold-500/10 text-gold-400" : "bg-white/5 text-white/40"}`}>
                      <Icon size={14} />
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <p className="text-sm font-semibold text-ivory/85">{meta.label}</p>
                        <span className={`badge px-2 py-0.5 text-[10px] ${SEVERITY_STYLE[e.severity] ?? SEVERITY_STYLE.INFO}`}>{e.severity}</span>
                        {e.email && <span className="font-mono text-xs text-gold-400/80">{e.email}</span>}
                        {e.ip && e.ip !== "local" && <span className="font-mono text-[11px] text-white/35">from {e.ip}</span>}
                        <span className="ml-auto shrink-0 text-[11px] text-white/35">{timeAgo(e.createdAt)}</span>
                      </div>
                      {e.detail && <p className="mt-1 text-xs leading-relaxed text-white/45">{e.detail}</p>}
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* defences + staff 2fa */}
        <div className="space-y-4 xl:col-span-2">
          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><HardHat size={17} className="text-gold-400" /> Active Shields</h2>
            <div className="mt-4 space-y-3.5">
              {defences.map((d) => (
                <div key={d.label} className="flex items-start gap-3">
                  <span className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-full ${d.on ? "bg-green-500/15 text-green-400" : "bg-gold-500/15 text-gold-400"}`}>
                    {d.on ? <CheckCircle2 size={13} /> : <AlertTriangle size={13} />}
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ivory/85">{d.label}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/45">{d.detail}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="card p-5">
            <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><Database size={17} className="text-gold-400" /> Staff 2FA Status</h2>
            <p className="mt-1.5 text-xs text-white/45">Turn 2FA on for any account from <span className="text-gold-300">Permissions</span> &rarr; Two-Factor. Every green shield is one password a hacker cannot use alone.</p>
            <div className="mt-4 space-y-2">
              {staff.map((s) => (
                <div key={s.id} className="flex items-center gap-3 rounded-lg border border-white/5 bg-ink-800/60 px-3 py-2">
                  <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-[10px] font-bold text-ink-950" style={{ background: s.avatarColor }}>{initials(s.name)}</span>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-xs font-semibold text-ivory/85">{s.name}</p>
                    <p className="truncate text-[10px] text-white/35">{s.email}</p>
                  </div>
                  <span className={`badge shrink-0 px-2 py-0.5 text-[10px] ${s.twoFactorEnabled ? "bg-green-500/15 text-green-300" : "bg-white/10 text-white/40"}`}>
                    {s.twoFactorEnabled ? "2FA on" : "2FA off"}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <div className="card border-gold-500/30 bg-gold-500/5 p-5">
            <h2 className="flex items-center gap-2 font-serif text-base font-bold text-gold-300"><ShieldCheck size={16} /> Before Going Live</h2>
            <ol className="mt-3 list-decimal space-y-2 pl-4 text-xs leading-relaxed text-white/55">
              <li>Remove the demo account panel from the public sign-in page — it prints working staff passwords to every visitor.</li>
              <li>Give every staff member a private password (not the shared demo one) and switch 2FA on for MD, GM and managers.</li>
              <li>Deploy on HTTPS with your final domain, then enable X-Frame-Options and a Content-Security-Policy in next.config.ts.</li>
              <li>Keep taking encrypted backups from Data Management — they are your recovery if anything is ever corrupted.</li>
            </ol>
          </div>
        </div>
      </div>
    </div>
  );
}
