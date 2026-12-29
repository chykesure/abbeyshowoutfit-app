"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { ShieldCheck, ShieldOff, Loader2, Copy, Check, KeyRound } from "lucide-react";

export default function TwoFactorCard({ enabled, name }: { enabled: boolean; name: string }) {
  const router = useRouter();
  const [stage, setStage] = useState<"idle" | "scan" | "done">(enabled ? "done" : "idle");
  const [secret, setSecret] = useState("");
  const [uri, setUri] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [copied, setCopied] = useState(false);
  const [qr, setQr] = useState<string | null>(null);

  const start = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/2fa-setup", { method: "POST" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not start setup");
      setSecret(data.secret);
      setUri(data.uri);
      // QR rendered by a local SVG generator endpoint-free approach: use chart API fallback (no key needed)
      setQr(`/api/auth/qr?data=${encodeURIComponent(data.uri)}`);
      setStage("scan");
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Setup failed" });
    } finally {
      setBusy(false);
    }
  };

  const enable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/2fa-enable", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not enable");
      setMsg({ ok: true, text: data.message });
      setStage("done");
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Failed" });
    } finally {
      setBusy(false);
    }
  };

  const disable = async () => {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/auth/2fa-disable", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ code }) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Could not disable");
      setMsg({ ok: true, text: data.message });
      setStage("idle");
      setCode("");
      router.refresh();
    } catch (e) {
      setMsg({ ok: false, text: e instanceof Error ? e.message : "Failed" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="card mt-6 p-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-2 font-serif text-xl font-bold text-ivory">
            <KeyRound size={18} className="text-gold-400" /> Two-Factor Authentication
            {stage === "done" ? (
              <span className="rounded-full border border-emerald-500/40 bg-emerald-500/10 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300">Active</span>
            ) : (
              <span className="rounded-full border border-white/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-white/45">Off</span>
            )}
          </h2>
          <p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/55">
            Add a second lock to your account ({name}). After your password, you will type a 6-digit code from an
            authenticator app — even a stolen password alone cannot enter the command centre.
          </p>
        </div>
        {stage !== "done" && stage === "idle" && (
          <button onClick={start} disabled={busy} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm">
            {busy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={15} />} Enable 2FA
          </button>
        )}
      </div>

      {msg && (
        <p className={`mt-4 rounded-lg border px-3 py-2 text-xs ${msg.ok ? "border-emerald-500/40 bg-emerald-500/10 text-emerald-300" : "border-royal-500/40 bg-royal-500/10 text-royal-400"}`}>{msg.text}</p>
      )}

      {stage === "scan" && (
        <div className="mt-5 grid gap-5 border-t border-white/10 pt-5 md:grid-cols-2">
          <div>
            <p className="text-sm font-semibold text-ivory/85">1. Scan with your authenticator app</p>
            <p className="mt-1 text-xs leading-relaxed text-white/50">
              Google Authenticator, Authy or Microsoft Authenticator — scan this QR, or paste the code below manually.
            </p>
            {qr && (
              <div className="mt-3 rounded-xl border border-white/10 bg-white p-3">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={qr} alt="2FA QR code" className="mx-auto h-44 w-44" />
              </div>
            )}
            <div className="mt-3 flex items-center gap-2">
              <code className="rounded-lg border border-white/10 bg-ink-850 px-3 py-1.5 font-mono text-xs text-gold-300">{secret}</code>
              <button
                onClick={() => { navigator.clipboard.writeText(secret); setCopied(true); setTimeout(() => setCopied(false), 1500); }}
                className="rounded-lg border border-white/10 p-1.5 text-white/50 hover:text-gold-300"
                title="Copy secret"
              >
                {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
              </button>
            </div>
          </div>
          <div>
            <p className="text-sm font-semibold text-ivory/85">2. Confirm the 6-digit code</p>
            <p className="mt-1 text-xs text-white/50">The app generates a fresh code every 30 seconds — enter the current one.</p>
            <input
              inputMode="numeric" maxLength={6}
              className="input mt-3 text-center font-mono text-xl tracking-[0.5em]"
              value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000"
            />
            <div className="mt-3 flex gap-2.5">
              <button onClick={enable} disabled={busy || code.length !== 6} className="btn-gold flex items-center gap-2 px-5 py-2.5 text-sm">
                {busy ? <Loader2 size={14} className="animate-spin" /> : <ShieldCheck size={15} />} Activate 2FA
              </button>
              <button onClick={() => setStage("idle")} className="btn-ghost px-4 py-2.5 text-sm">Cancel</button>
            </div>
          </div>
        </div>
      )}

      {stage === "done" && (
        <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-white/10 pt-4">
          <p className="text-xs text-white/50">To switch 2FA off, enter the current code from your app:</p>
          <input
            inputMode="numeric" maxLength={6}
            className="input w-32 text-center font-mono tracking-[0.3em]"
            value={code} onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))} placeholder="000000"
          />
          <button onClick={disable} disabled={busy || code.length !== 6} className="flex items-center gap-2 rounded-lg border border-royal-500/40 px-4 py-2 text-xs text-royal-400 transition hover:bg-royal-500/10">
            {busy ? <Loader2 size={13} className="animate-spin" /> : <ShieldOff size={14} />} Switch off
          </button>
        </div>
      )}
    </div>
  );
}
