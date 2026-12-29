"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, LogIn, Crown, ShieldCheck, Home, ExternalLink, LayoutDashboard, Hammer, Users, GraduationCap } from "lucide-react";

// Left-panel showcase: fills the brand side of the sign-in card so it reads
// like a product, not an empty poster.
const PLATFORM_FEATURES = [
  { icon: LayoutDashboard, title: "Executive Dashboard", line: "Live sales, revenue and branch performance at a glance." },
  { icon: Hammer, title: "Production Tracking", line: "Every piece followed from the cutting table to delivery." },
  { icon: Users, title: "Customer Portal", line: "Measurements, orders, invoices and loyalty rewards." },
  { icon: GraduationCap, title: "Fashion Academy", line: "Seminars, workshops and student registrations." },
];

const HOUSE_CHIPS = ["Since 2011", "Two branches, Ilesa", "9 staff roles"];

const DEMO_ACCOUNTS = [
  { label: "Managing Director", email: "md@abbeyshowoutfit.com", icon: "👑" },
  { label: "General Manager", email: "gm@abbeyshowoutfit.com", icon: "💼" },
  { label: "Branch Manager, Show Room", email: "aba.bm@abbeyshowoutfit.com", icon: "🏬" },
  { label: "Branch Manager, Production Office", email: "ilesa.bm@abbeyshowoutfit.com", icon: "🏬" },
  { label: "Accountant", email: "accounts@abbeyshowoutfit.com", icon: "📊" },
  { label: "Sales Officer, Show Room", email: "sales.aba@abbeyshowoutfit.com", icon: "🧾" },
  { label: "Sales Officer, Production Office", email: "sales.ilesa@abbeyshowoutfit.com", icon: "🧾" },
  { label: "Production Manager", email: "production@abbeyshowoutfit.com", icon: "✂️" },
  { label: "Tailor", email: "tailor.ibrahim@abbeyshowoutfit.com", icon: "🧵" },
  { label: "Storekeeper", email: "store@abbeyshowoutfit.com", icon: "📦" },
  { label: "Customer Portal", email: "customer@demo.com", icon: "🛍️" },
];

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cookieBlocked, setCookieBlocked] = useState(false);
  // two-factor step
  const [challenge, setChallenge] = useState<string | null>(null);
  const [twoFactorName, setTwoFactorName] = useState("");
  const [totpCode, setTotpCode] = useState("");

  const submit = async (e?: React.FormEvent, overEmail?: string) => {
    e?.preventDefault();
    setError(null);
    setCookieBlocked(false);
    setLoading(true);
    const em = overEmail ?? email;
    // one-click demo buttons pass the account email; their password is always abbey2025
    const pw = overEmail ? "abbey2025" : password;
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email: em, password: pw || "abbey2025" }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Login failed");
      // account protected by 2FA: show the authenticator code step
      if (data.need2fa) {
        setChallenge(data.challenge);
        setTwoFactorName(data.name ?? "");
        setLoading(false);
        return;
      }
      await finishLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Login failed");
      setLoading(false);
    }
  };

  const finishLogin = async (data: { role?: string; name?: string }) => {
    // confirm the session cookie actually persisted (blocked in some
    // sandboxed/preview iframes). Fall back to opening a real tab.
    const me = await fetch("/api/auth/me").then((r) => r.json());
    if (!me?.user) {
      setCookieBlocked(true);
      setLoading(false);
      return;
    }
    // role-aware redirect
    router.push(data.role === "CUSTOMER" ? "/account" : "/admin");
    router.refresh();
  };

  const submit2FA = async (e?: React.FormEvent) => {
    e?.preventDefault();
    setError(null);
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-2fa", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge, code: totpCode }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Verification failed");
      await finishLogin(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
      setLoading(false);
    }
  };

  const openFullSite = () => {
    window.open("/login", "_blank");
  };

  return (
    <div className="flex min-h-screen flex-col bg-ink-950 px-4 py-6 sm:py-10">
      {/* site navigation bar, always available */}
      <div className="mx-auto flex w-full max-w-4xl items-center justify-between pb-6">
        <Link href="/" className="flex items-center gap-2.5 text-sm font-medium text-white/60 transition hover:text-gold-300">
          <Home size={15} /> Back to Homepage
        </Link>
        <Link href="/" className="flex items-center gap-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.png" alt="Abbeyshowoutfit home" className="h-9 w-auto rounded-md" />
        </Link>
        <Link href="/track" className="text-sm font-medium text-white/60 transition hover:text-gold-300">
          Track Order
        </Link>
      </div>

      <div className="mx-auto flex w-full flex-1 items-center justify-center">
      <div className="w-full max-w-4xl overflow-hidden rounded-2xl border border-white/10 bg-ink-900 shadow-card lg:grid lg:grid-cols-2">
        {/* brand side */}
        <div className="relative hidden flex-col border-r border-white/10 bg-ink-950 p-10 lg:flex">
          <div className="pattern-bg absolute inset-0 opacity-50" />
          <div className="relative">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Abbeyshowoutfit" className="h-24 w-auto rounded-lg" />
            <p className="mt-4 font-serif text-xl italic text-gold-400">&ldquo;God Is The Great Designer&rdquo;</p>
          </div>

          {/* platform showcase — fills the previously empty middle of the panel */}
          <div className="relative my-auto py-8">
            <p className="text-[10px] font-semibold uppercase tracking-[0.28em] text-gold-500">Inside The Command Centre</p>
            <div className="mt-5 space-y-4">
              {PLATFORM_FEATURES.map((f) => (
                <div key={f.title} className="flex items-start gap-3.5">
                  <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-gold-500/30 bg-gold-500/10 text-gold-400">
                    <f.icon size={16} />
                  </span>
                  <div>
                    <p className="text-sm font-semibold text-ivory/90">{f.title}</p>
                    <p className="mt-0.5 text-xs leading-relaxed text-white/45">{f.line}</p>
                  </div>
                </div>
              ))}
            </div>
            <div className="mt-6 flex flex-wrap gap-2">
              {HOUSE_CHIPS.map((chip) => (
                <span key={chip} className="rounded-full border border-white/10 bg-ink-800/80 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-white/45">{chip}</span>
              ))}
            </div>
          </div>

          <div className="relative">
            <div className="gold-divider mb-5" />
            <h2 className="font-serif text-2xl font-bold leading-snug text-ivory">One Platform.<br />The Entire Fashion House.</h2>
            <p className="mt-3 text-sm leading-relaxed text-white/55">
              Executive dashboards, branch operations, production tracking, inventory and the customer portal, all behind one secure, role-aware login.
            </p>
            <div className="mt-5 flex items-center gap-2 text-xs text-gold-400"><ShieldCheck size={14} /> Role-based access · session secured</div>
          </div>
        </div>

        {/* form side */}
        <div className="p-8 sm:p-10">
          {/* centered brand mark, fills the previously empty top of the form */}
          <div className="flex flex-col items-center text-center">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/logo.png" alt="Abbeyshowoutfit" className="h-28 w-auto rounded-xl border border-gold-500/30 shadow-gold" />
            <p className="kicker mt-5">Welcome Back</p>
            <h1 className="mt-2 font-serif text-3xl font-black text-ivory">Sign In</h1>
          </div>

          {challenge ? (
            <form onSubmit={submit2FA} className="mt-7 space-y-4">
              <div className="rounded-xl border border-gold-500/30 bg-gold-500/5 p-4 text-center">
                <ShieldCheck size={22} className="mx-auto text-gold-400" />
                <p className="mt-2 font-serif text-lg font-bold text-ivory">Two-factor verification</p>
                <p className="mt-1.5 text-xs leading-relaxed text-white/55">
                  {twoFactorName ? `${twoFactorName}, enter` : "Enter"} the current 6-digit code from your authenticator app to finish signing in.
                </p>
              </div>
              <div><label className="label">Authenticator code</label>
                <input inputMode="numeric" maxLength={6} required className="input text-center font-mono text-xl tracking-[0.5em]" value={totpCode} onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, ""))} placeholder="000000" />
              </div>
              {error && <p className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
              <button type="submit" disabled={loading || totpCode.length !== 6} className="btn-gold w-full py-3.5">
                {loading ? <Loader2 size={16} className="animate-spin" /> : <><ShieldCheck size={16} /> Verify & Sign In</>}
              </button>
              <button type="button" onClick={() => { setChallenge(null); setTotpCode(""); setError(null); }} className="w-full text-center text-xs text-white/45 underline">Back to password sign-in</button>
            </form>
          ) : (
          <form onSubmit={submit} className="mt-7 space-y-4">
            <div><label className="label">Email</label><input type="email" required className="input" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@abbeyshowoutfit.com" /></div>
            <div><label className="label">Password</label><input type="password" required className="input" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="••••••••" /></div>
            {error && <p className="rounded-lg border border-royal-500/40 bg-royal-500/10 px-3 py-2 text-xs text-royal-400">{error}</p>}
            {cookieBlocked && (
              <div className="rounded-lg border border-gold-500/40 bg-gold-500/10 px-3 py-2.5 text-xs text-gold-300">
                <p className="font-semibold">You are signed in, but this preview window blocked the session cookie.</p>
                <button onClick={openFullSite} className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-gold-500/50 bg-gold-500/15 px-3 py-1.5 font-semibold transition hover:bg-gold-500/25">
                  <ExternalLink size={12} /> Open the full site in a new tab
                </button>
              </div>
            )}
            <button type="submit" disabled={loading} className="btn-gold w-full py-3.5">
              {loading ? <Loader2 size={16} className="animate-spin" /> : <><LogIn size={16} /> Sign In</>}
            </button>
          </form>
          )}

          <p className="mt-4 text-center text-sm text-white/50">
            New customer? <Link href="/register" className="text-gold-400 underline">Create an account</Link>
          </p>

          {/* demo accounts */}
          {!challenge && (
          <div className="mt-7 rounded-xl border border-gold-500/25 bg-gold-500/5 p-4">
            <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-gold-400"><Crown size={13} /> Demo accounts, one-click</p>
            <p className="mt-1 text-[11px] text-white/45">Password for every demo account: <span className="font-mono text-gold-300">abbey2025</span></p>
            <div className="mt-3 grid max-h-52 grid-cols-1 gap-1.5 overflow-y-auto pr-1">
              {DEMO_ACCOUNTS.map((a) => (
                <button key={a.email} onClick={() => { setEmail(a.email); setPassword("abbey2025"); submit(undefined, a.email); }}
                  className="flex items-center justify-between rounded-lg border border-white/10 bg-ink-800 px-3 py-2 text-left text-xs text-white/70 transition hover:border-gold-500/50 hover:text-gold-300">
                  <span>{a.icon} {a.label}</span>
                  <span className="font-mono text-[10px] text-white/35">{a.email}</span>
                </button>
              ))}
            </div>
          </div>
          )}
        </div>
      </div>
      </div>
      <div className="mx-auto w-full max-w-4xl pt-6 text-center">
        <p className="text-xs text-white/30">
          Powered by{" "}
          <a href="https://ng.linkedin.com/company/chyketech-it-solutions" target="_blank" rel="noopener noreferrer" className="text-white/45 underline decoration-white/20 underline-offset-2 transition hover:text-gold-400">
            Chyketech IT Solution
          </a>
        </p>
      </div>
    </div>
  );
}
