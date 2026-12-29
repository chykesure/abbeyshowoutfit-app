"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { formatDateTime } from "@/lib/utils";
import {
  DatabaseBackup, ShieldCheck, Download, Trash2, RotateCcw, Lock, KeyRound,
  FileCheck2, EyeOff, AlertTriangle, History, HardDrive, Activity, Loader2, Fingerprint, CalendarClock,
} from "lucide-react";

export type BackupRow = {
  id: string; filename: string; label: string | null; sizeBytes: number;
  tableCount: number; recordCount: number; checksum: string; createdAt: string;
  createdByName: string; integrity: "OK" | "FAIL";
};
export type AuditRow = {
  id: string; actorName: string; actorRole: string; action: string; target: string | null;
  detail: string | null; ip: string | null; severity: string; createdAt: string;
};
export type ScopeRow = { key: string; label: string; description: string; count: number };

const ACTION_LABELS: Record<string, string> = {
  BACKUP_CREATE: "Backup created",
  BACKUP_DOWNLOAD: "Backup downloaded",
  BACKUP_DELETE: "Backup deleted",
  BACKUP_RESTORE: "Data restored",
  DATA_ERASE: "Data erased",
  VERIFY_FAIL: "Password failed",
  ACCESS_DENIED: "Access denied",
  VERIFY_OK: "Identity verified",
};

const SEVERITY_STYLE: Record<string, string> = {
  INFO: "bg-white/10 text-white/60",
  WARNING: "bg-gold-500/15 text-gold-300",
  CRITICAL: "bg-royal-500/20 text-royal-300",
};

const SECURITY_MEASURES = [
  { icon: KeyRound, title: "Password re-verification", text: "Every backup, restore, delete and erase demands your personal password again, even while signed in." },
  { icon: FileCheck2, title: "SHA-256 integrity checksums", text: "Each backup carries a fingerprint; download and restore refuse anything that does not match byte-for-byte." },
  { icon: Lock, title: "AES-256-GCM encryption at rest", text: "Backup files on the server are fully encrypted. The key never leaves the server and files are never publicly reachable." },
  { icon: EyeOff, title: "Secrets never exported", text: "Live session tokens and staff password hashes are excluded from backups and untouched by restore." },
  { icon: Fingerprint, title: "Append-only audit trail", text: "Who did what, when, from which IP and device. It cannot be erased from this module, even by a full reset." },
  { icon: ShieldCheck, title: "Role-locked + rate limited", text: "MD and GM only. Backups capped at 5 per 10 minutes, downloads at 20 per hour, erases at 3 per 10 minutes." },
  { icon: AlertTriangle, title: "Lockout on failed verifications", text: "Three wrong passwords in five minutes temporarily locks all data operations for that account." },
  { icon: RotateCcw, title: "Automatic safety snapshots", text: "Before any restore or full reset, the system silently takes a fresh backup so the action can be reversed." },
];

export default function DataConsole({
  stats, backups, auditTrail, scopes, role, autoBackupEnabled,
}: {
  stats: { tables: Array<{ name: string; count: number }>; totalRecords: number; dbSizeBytes: number };
  backups: BackupRow[];
  auditTrail: AuditRow[];
  scopes: ScopeRow[];
  role: string;
  autoBackupEnabled: boolean;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [msg, setMsg] = useState<{ kind: "ok" | "err"; text: string } | null>(null);
  const [backupLabel, setBackupLabel] = useState("");
  const [backupPassword, setBackupPassword] = useState("");
  const [eraseScopes, setEraseScopes] = useState<string[]>([]);
  const [erasePhrase, setErasePhrase] = useState("");
  const [erasePassword, setErasePassword] = useState("");
  const [rowAction, setRowAction] = useState<{ id: string; kind: "delete" | "restore" } | null>(null);
  const [rowPassword, setRowPassword] = useState("");

  const isMD = role === "MANAGING_DIRECTOR";
  const needPhrase = eraseScopes.includes("FULL_RESET") ? "RESET ABBEYSHOW" : "ERASE";

  const post = async (url: string, body: Record<string, unknown>, key: string, okText?: (data: Record<string, unknown>) => string) => {
    setBusy(key); setMsg(null);
    try {
      const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setMsg({ kind: "ok", text: okText ? okText(data) : data.message ?? "Done." });
      setRowAction(null); setRowPassword("");
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Request failed" });
    } finally {
      setBusy(null);
    }
  };

  const del = async (url: string, body: Record<string, unknown>, key: string) => {
    setBusy(key); setMsg(null);
    try {
      const res = await fetch(url, { method: "DELETE", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error ?? "Request failed");
      setMsg({ kind: "ok", text: data.message ?? "Deleted." });
      setRowAction(null); setRowPassword("");
      router.refresh();
    } catch (e) {
      setMsg({ kind: "err", text: e instanceof Error ? e.message : "Request failed" });
    } finally {
      setBusy(null);
    }
  };

  const kb = (bytes: number) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(2)} MB` : `${(bytes / 1024).toFixed(1)} KB`);
  const lastBackup = backups[0];

  return (
    <div className="space-y-6">
      {msg && (
        <div className={`flex items-start gap-2 rounded-lg border px-4 py-3 text-sm ${msg.kind === "ok" ? "border-gold-500/40 bg-gold-500/10 text-gold-300" : "border-royal-500/50 bg-royal-500/10 text-royal-300"}`}>
          {msg.kind === "ok" ? <ShieldCheck size={15} className="mt-0.5 shrink-0" /> : <AlertTriangle size={15} className="mt-0.5 shrink-0" />}
          <span>{msg.text}</span>
        </div>
      )}

      {/* overview */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="card p-5"><HardDrive size={18} className="text-gold-400" /><p className="mt-2 text-xs uppercase tracking-wider text-white/45">Database Size</p><p className="mt-1 font-serif text-2xl font-bold text-ivory">{kb(stats.dbSizeBytes)}</p></div>
        <div className="card p-5"><Activity size={18} className="text-gold-400" /><p className="mt-2 text-xs uppercase tracking-wider text-white/45">Total Records</p><p className="mt-1 font-serif text-2xl font-bold text-ivory">{stats.totalRecords.toLocaleString()}</p></div>
        <div className="card p-5"><DatabaseBackup size={18} className="text-gold-400" /><p className="mt-2 text-xs uppercase tracking-wider text-white/45">Encrypted Backups</p><p className="mt-1 font-serif text-2xl font-bold text-ivory">{backups.length}</p></div>
        <div className="card p-5"><History size={18} className="text-gold-400" /><p className="mt-2 text-xs uppercase tracking-wider text-white/45">Last Backup</p><p className="mt-1 text-sm font-semibold text-ivory">{lastBackup ? formatDateTime(lastBackup.createdAt) : "None yet"}</p></div>
      </div>

      {/* security posture */}
      <div className="card p-6">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><ShieldCheck size={18} className="text-gold-400" /> Security Measures Active On This Module</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {SECURITY_MEASURES.map((m) => (
            <div key={m.title} className="rounded-lg border border-gold-500/20 bg-gold-500/5 p-3.5">
              <p className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-gold-300"><m.icon size={14} /> {m.title}</p>
              <p className="mt-1.5 text-[11px] leading-relaxed text-white/50">{m.text}</p>
            </div>
          ))}
        </div>
      </div>

      {/* automatic daily backup */}
      <div className="card flex flex-wrap items-center justify-between gap-4 p-6">
        <div className="flex items-start gap-3">
          <CalendarClock size={20} className="mt-0.5 text-gold-400" />
          <div>
            <h2 className="font-serif text-lg font-bold text-ivory">Automatic daily backup</h2>
            <p className="mt-1 max-w-2xl text-sm leading-relaxed text-white/50">
              When ON, the system takes a fresh encrypted snapshot automatically — at most once per day — every time
              this console is the first opened for the day. It carries the same encryption, checksum and audit trail
              as manual backups.
            </p>
          </div>
        </div>
        <button
          onClick={async () => {
            setBusy("auto");
            const res = await fetch("/api/admin/data", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ autoBackup: !autoBackupEnabled }) });
            const data = await res.json().catch(() => ({}));
            setMsg(res.ok ? { kind: "ok", text: data.message } : { kind: "err", text: data.error ?? "Could not update." });
            setBusy(null);
            if (res.ok) router.refresh();
          }}
          disabled={busy !== null}
          className={`flex items-center gap-2 rounded-xl border px-5 py-3 text-sm font-semibold transition ${autoBackupEnabled ? "border-emerald-500/50 bg-emerald-500/10 text-emerald-300" : "border-white/15 bg-ink-800 text-white/50 hover:border-gold-500/40"}`}
        >
          {busy === "auto" ? <Loader2 size={15} className="animate-spin" /> : <CalendarClock size={15} />}
          {autoBackupEnabled ? "ON — running daily" : "OFF — manual only"}
        </button>
      </div>

      {/* create backup */}
      <div className="card p-6">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><DatabaseBackup size={18} className="text-gold-400" /> Create Encrypted Backup</h2>
        <p className="mt-1 text-sm text-white/50">Captures every business table, encrypts it with AES-256-GCM and stores it with a SHA-256 fingerprint. Live sessions and staff password hashes are never included.</p>
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input className="input" placeholder="Label (e.g. Before December clearance)" value={backupLabel} onChange={(e) => setBackupLabel(e.target.value)} maxLength={80} />
          <input className="input" type="password" placeholder="Your login password to authorise" value={backupPassword} onChange={(e) => setBackupPassword(e.target.value)} autoComplete="current-password" />
          <button
            className="btn-gold justify-center whitespace-nowrap py-2.5"
            disabled={busy !== null || !backupPassword}
            onClick={() => post("/api/admin/data/backup", { password: backupPassword, label: backupLabel }, "create", () => {
              setBackupPassword(""); setBackupLabel("");
              return "Encrypted backup created and checksum-verified.";
            })}
          >
            {busy === "create" ? <Loader2 size={15} className="animate-spin" /> : <><Lock size={14} /> Back Up Now</>}
          </button>
        </div>
      </div>

      {/* backup vault */}
      <div className="card overflow-hidden p-0">
        <div className="flex items-center justify-between p-6 pb-4">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><DatabaseBackup size={18} className="text-gold-400" /> Backup Vault</h2>
          <span className="text-xs text-white/40">{backups.length} on server · encrypted, outside the public web root</span>
        </div>
        {backups.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-white/40">No backups yet. Create the first one above — it is the cheapest insurance the business can buy.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-lux">
              <thead><tr><th>Created</th><th>Label</th><th>Records</th><th>Size</th><th>Checksum</th><th>Integrity</th><th>Created By</th><th className="text-right">Actions</th></tr></thead>
              <tbody>
                {backups.map((b) => (
                  <tr key={b.id}>
                    <td className="whitespace-nowrap">{formatDateTime(b.createdAt)}</td>
                    <td>{b.label ?? <span className="text-white/35">Untitled</span>}</td>
                    <td>{b.recordCount.toLocaleString()}</td>
                    <td>{kb(b.sizeBytes)}</td>
                    <td className="font-mono text-[10px] text-white/40">{b.checksum.slice(0, 12)}…</td>
                    <td><span className={`badge ${b.integrity === "OK" ? "bg-gold-500/15 text-gold-300" : "bg-royal-500/20 text-royal-300"}`}>{b.integrity === "OK" ? "Verified" : "Tampered"}</span></td>
                    <td className="text-white/60">{b.createdByName}</td>
                    <td>
                      <div className="flex items-center justify-end gap-1.5">
                        <a href={`/api/admin/data/backup/${b.id}/download`} className="btn-ghost btn-sm" title="Download after integrity check"><Download size={12} /> JSON</a>
                        {isMD && <button onClick={() => setRowAction({ id: b.id, kind: "restore" })} className="btn-ghost btn-sm" title="Restore this snapshot"><RotateCcw size={12} /> Restore</button>}
                        <button onClick={() => setRowAction({ id: b.id, kind: "delete" })} className="btn-ghost btn-sm text-royal-400" title="Delete backup"><Trash2 size={12} /></button>
                      </div>
                      {rowAction?.id === b.id && (
                        <div className="mt-2 rounded-lg border border-gold-500/30 bg-ink-800 p-3 text-left">
                          {rowAction.kind === "restore" ? (
                            <>
                              <p className="text-[11px] font-semibold text-gold-300">Restore replaces ALL current business data with this snapshot (staff accounts, branches, settings and the audit trail are untouched). A safety snapshot is taken first.</p>
                              <RestoreConfirm id={b.id} busy={busy} post={post} />
                            </>
                          ) : (
                            <div className="flex gap-2">
                              <input className="input flex-1" type="password" placeholder="Your password to authorise deletion" value={rowPassword} onChange={(e) => setRowPassword(e.target.value)} autoComplete="current-password" />
                              <button className="btn-sm bg-royal-600 px-3 text-white" disabled={busy !== null || !rowPassword}
                                onClick={() => del(`/api/admin/data/backup?id=${b.id}`, { id: b.id, password: rowPassword }, `del-${b.id}`)}>
                                {busy === `del-${b.id}` ? <Loader2 size={12} className="animate-spin" /> : "Delete"}
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* danger zone */}
      <div className="card border-royal-500/30 p-6">
        <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-royal-300"><AlertTriangle size={18} /> Danger Zone — Erase Data</h2>
        <p className="mt-1 text-sm text-white/50">Whitelisted scopes only. Everything is deleted inside a single transaction and recorded in the audit trail. Orders block Customers; order items block Inventory.</p>
        <div className="mt-4 grid gap-2.5 sm:grid-cols-2 xl:grid-cols-3">
          {scopes.map((s) => {
            const checked = eraseScopes.includes(s.key);
            return (
              <label key={s.key} className={`flex cursor-pointer gap-3 rounded-lg border p-3.5 transition ${checked ? "border-royal-500/60 bg-royal-500/10" : "border-white/10 bg-ink-800 hover:border-white/25"}`}>
                <input type="checkbox" className="mt-1 accent-[#4A90D9]" checked={checked}
                  onChange={() => setEraseScopes((prev) => checked ? prev.filter((k) => k !== s.key) : [...prev, s.key])} />
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-ivory">{s.label} <span className="ml-1 badge bg-white/10 text-white/55">{s.count}</span></span>
                  <span className="mt-0.5 block text-[11px] leading-relaxed text-white/45">{s.description}</span>
                </span>
              </label>
            );
          })}
        </div>
        {isMD && (
          <label className="mt-3 flex cursor-pointer gap-3 rounded-lg border border-royal-500/50 bg-royal-500/10 p-3.5">
            <input type="checkbox" className="mt-1 accent-[#4A90D9]" checked={eraseScopes.includes("FULL_RESET")}
              onChange={() => setEraseScopes((prev) => prev.includes("FULL_RESET") ? prev.filter((k) => k !== "FULL_RESET") : [...prev, "FULL_RESET"])} />
            <span>
              <span className="block text-sm font-bold text-royal-300">FULL RESET — Managing Director only</span>
              <span className="mt-0.5 block text-[11px] text-white/55">Wipes every business table including customer logins. Staff accounts, branches, settings, backups and the audit trail survive. Requires the phrase RESET ABBEYSHOW.</span>
            </span>
          </label>
        )}
        <div className="mt-4 grid gap-3 sm:grid-cols-[1fr_1fr_auto]">
          <input className="input" placeholder={`Type ${needPhrase} to confirm`} value={erasePhrase} onChange={(e) => setErasePhrase(e.target.value)} />
          <input className="input" type="password" placeholder="Your login password to authorise" value={erasePassword} onChange={(e) => setErasePassword(e.target.value)} autoComplete="current-password" />
          <button
            className="btn bg-royal-600 justify-center whitespace-nowrap px-5 py-2.5 font-semibold text-white hover:bg-royal-500"
            disabled={busy !== null || eraseScopes.length === 0 || !erasePassword || erasePhrase.trim().toUpperCase() !== needPhrase}
            onClick={() => post("/api/admin/data/erase", { password: erasePassword, phrase: erasePhrase, scopes: eraseScopes }, "erase", () => {
              setErasePhrase(""); setErasePassword(""); setEraseScopes([]);
              return "Erase complete. Every deletion is recorded in the audit trail below.";
            })}
          >
            {busy === "erase" ? <Loader2 size={15} className="animate-spin" /> : <><Trash2 size={14} /> Erase Selected</>}
          </button>
        </div>
      </div>

      {/* audit trail */}
      <div className="card overflow-hidden p-0">
        <div className="p-6 pb-4">
          <h2 className="flex items-center gap-2 font-serif text-lg font-bold text-ivory"><History size={18} className="text-gold-400" /> Security Audit Trail</h2>
          <p className="mt-1 text-xs text-white/45">Append-only. Survives restores and full resets — no one can wipe their own tracks.</p>
        </div>
        {auditTrail.length === 0 ? (
          <p className="px-6 pb-6 text-sm text-white/40">No security events recorded yet.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="table-lux">
              <thead><tr><th>When</th><th>Actor</th><th>Role</th><th>Action</th><th>Target</th><th>Detail</th><th>IP Address</th><th>Severity</th></tr></thead>
              <tbody>
                {auditTrail.map((a) => (
                  <tr key={a.id}>
                    <td className="whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                    <td className="font-semibold text-ivory/85">{a.actorName}</td>
                    <td className="text-white/50">{a.actorRole.replace("_", " ")}</td>
                    <td>{ACTION_LABELS[a.action] ?? a.action}</td>
                    <td className="font-mono text-[10px] text-white/45">{a.target ?? "—"}</td>
                    <td className="max-w-[340px] text-xs text-white/55">{a.detail ?? "—"}</td>
                    <td className="font-mono text-[10px] text-white/45">{a.ip ?? "—"}</td>
                    <td><span className={`badge ${SEVERITY_STYLE[a.severity] ?? SEVERITY_STYLE.INFO}`}>{a.severity}</span></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}

/** Restore confirmation sub-form: typed phrase + password */
function RestoreConfirm({ id, busy, post }: {
  id: string;
  busy: string | null;
  post: (url: string, body: Record<string, unknown>, key: string, okText?: (d: Record<string, unknown>) => string) => Promise<void>;
}) {
  const [phrase, setPhrase] = useState("");
  const [pw, setPw] = useState("");
  return (
    <div className="mt-2 space-y-2">
      <input className="input" placeholder='Type RESTORE to confirm' value={phrase} onChange={(e) => setPhrase(e.target.value)} />
      <div className="flex gap-2">
        <input className="input flex-1" type="password" placeholder="Your password to authorise" value={pw} onChange={(e) => setPw(e.target.value)} autoComplete="current-password" />
        <button className="btn bg-royal-600 px-3 text-white" disabled={busy !== null || !pw || phrase.trim().toUpperCase() !== "RESTORE"}
          onClick={() => post(`/api/admin/data/backup/${id}/restore`, { password: pw, phrase }, `restore-${id}`)}>
          {busy === `restore-${id}` ? <Loader2 size={12} className="animate-spin" /> : "Restore Now"}
        </button>
      </div>
    </div>
  );
}
