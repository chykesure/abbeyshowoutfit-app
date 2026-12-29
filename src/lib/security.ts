// ---------------------------------------------------------------------------
// Security Watch engine: rate limiting, brute-force lockout and a persistent
// security event feed for the /admin/security monitor.
//
// Design notes:
// - Sliding-window counters live in memory (globalThis so dev HMR keeps them).
//   They protect against online brute-force / form spam, which is the real
//   threat model for this site.
// - Every notable event is ALSO written to the SecurityEvent table, so the
//   Managing Director has a permanent, reviewable record in the dashboard.
// ---------------------------------------------------------------------------

import { db } from "./db";

// ---------- client ip ----------

export function getClientIp(req: Request): string {
  const xff = req.headers.get("x-forwarded-for");
  if (xff) return xff.split(",")[0].trim().slice(0, 60);
  return (req.headers.get("x-real-ip") ?? "local").trim().slice(0, 60) || "local";
}

export function getUserAgent(req: Request): string {
  return (req.headers.get("user-agent") ?? "").slice(0, 250);
}

// ---------- in-memory state (survives dev-server HMR via globalThis) ----------

type Store = {
  __abbeyRate?: Map<string, number[]>; // rate limit buckets: key -> hit timestamps
  __abbeyFail?: Map<string, number[]>; // failed logins per account: key -> timestamps
  __abbeyIpFail?: Map<string, number[]>; // failed logins per ip
  __abbeyLock?: Map<string, number>; // key (email or ip:IP) -> lock-until timestamp
};
const store = globalThis as unknown as Store;
const rateBuckets: Map<string, number[]> = (store.__abbeyRate ??= new Map());
const failBuckets: Map<string, number[]> = (store.__abbeyFail ??= new Map());
const ipFailBuckets: Map<string, number[]> = (store.__abbeyIpFail ??= new Map());
const locks: Map<string, number> = (store.__abbeyLock ??= new Map());

// ---------- tuning ----------

const FAIL_WINDOW_MS = 15 * 60 * 1000; // 15 minutes
const FAIL_LIMIT = 5; // failed tries per account before lockout
const ACCOUNT_LOCK_MS = 15 * 60 * 1000; // account stays locked 15 minutes
const IP_FAIL_LIMIT = 20; // failures across any accounts from one ip
const IP_LOCK_MS = 30 * 60 * 1000; // ip stays blocked 30 minutes

// ---------- rate limiting (sliding window) ----------

export function rateLimit(key: string, limit: number, windowMs: number): { ok: boolean; retryAfterSec: number } {
  const now = Date.now();
  const hits = (rateBuckets.get(key) ?? []).filter((t) => t > now - windowMs);
  if (hits.length >= limit) {
    rateBuckets.set(key, hits);
    return { ok: false, retryAfterSec: Math.max(1, Math.ceil((hits[0] + windowMs - now) / 1000)) };
  }
  hits.push(now);
  rateBuckets.set(key, hits);
  // opportunistic cleanup so the map never grows without bound
  if (rateBuckets.size > 5000) {
    for (const [k, v] of rateBuckets) {
      const alive = v.filter((t) => t > now - 3600_000);
      if (alive.length === 0) rateBuckets.delete(k);
      else rateBuckets.set(k, alive);
    }
  }
  return { ok: true, retryAfterSec: 0 };
}

/** Standard 429 response for throttled endpoints. */
export function tooMany(retryAfterSec: number, message = "Too many requests. Please wait a moment and try again.") {
  return Response.json({ error: message }, { status: 429, headers: { "Retry-After": String(retryAfterSec) } });
}

// ---------- security event log (persistent, feeds /admin/security) ----------

export async function logSecurityEvent(e: {
  kind: string;
  email?: string | null;
  ip?: string | null;
  userAgent?: string | null;
  detail?: string | null;
  severity?: "INFO" | "WARNING" | "CRITICAL";
}) {
  try {
    await db.securityEvent.create({
      data: {
        kind: e.kind,
        email: e.email ?? null,
        ip: e.ip ?? null,
        userAgent: e.userAgent ?? null,
        detail: e.detail ?? null,
        severity: e.severity ?? "INFO",
      },
    });
    // alert the house leadership the moment something serious happens
    if (e.severity === "CRITICAL") {
      await db.notification.create({
        data: {
          role: "MANAGING_DIRECTOR,GENERAL_MANAGER",
          type: "DANGER",
          title: "Security alert",
          message: `${e.kind.replace(/_/g, " ")} — ${e.email ?? e.ip ?? "unknown source"}. Open Security Watch for details.`,
          link: "/admin/security",
        },
      });
    }
  } catch {
    // logging must never break the request it is protecting
  }
}

// ---------- brute-force lockout ----------

function lockRemainingMs(key: string): number {
  return Math.max(0, (locks.get(key) ?? 0) - Date.now());
}

/** Is this account or source ip currently locked out? */
export function isLockedOut(email?: string, ip?: string): boolean {
  if (email && lockRemainingMs(email.toLowerCase()) > 0) return true;
  if (ip && lockRemainingMs(`ip:${ip}`) > 0) return true;
  return false;
}

export function lockoutRemainingSec(email?: string, ip?: string): number {
  const a = email ? lockRemainingMs(email.toLowerCase()) : 0;
  const b = ip ? lockRemainingMs(`ip:${ip}`) : 0;
  return Math.ceil(Math.max(a, b) / 1000);
}

/** Record a failed sign-in. Locks the account after 5 failures in 15 minutes,
 *  and blocks the source ip after 20 failures across any accounts. */
export async function registerFailedLogin(email: string, ip: string, userAgent: string) {
  const key = email.toLowerCase().trim().slice(0, 120);
  const now = Date.now();

  // account level
  const fails = (failBuckets.get(key) ?? []).filter((t) => t > now - FAIL_WINDOW_MS);
  fails.push(now);
  failBuckets.set(key, fails);
  await logSecurityEvent({ kind: "LOGIN_FAILED", email: key, ip, userAgent, severity: "WARNING" });

  if (fails.length >= FAIL_LIMIT && lockRemainingMs(key) <= 0) {
    locks.set(key, now + ACCOUNT_LOCK_MS);
    failBuckets.set(key, []);
    await logSecurityEvent({
      kind: "LOGIN_LOCKOUT",
      email: key,
      ip,
      userAgent,
      detail: `${FAIL_LIMIT} failed sign-ins within 15 minutes — sign-ins paused ${ACCOUNT_LOCK_MS / 60000} minutes`,
      severity: "CRITICAL",
    });
  }

  // ip level (catches one attacker spraying many accounts)
  const ipFails = (ipFailBuckets.get(ip) ?? []).filter((t) => t > now - FAIL_WINDOW_MS);
  ipFails.push(now);
  ipFailBuckets.set(ip, ipFails);
  if (ipFails.length >= IP_FAIL_LIMIT && lockRemainingMs(`ip:${ip}`) <= 0) {
    locks.set(`ip:${ip}`, now + IP_LOCK_MS);
    ipFailBuckets.set(ip, []);
    await logSecurityEvent({
      kind: "LOGIN_LOCKOUT",
      ip,
      userAgent,
      detail: `${IP_FAIL_LIMIT} failed sign-ins from this address within 15 minutes — address blocked ${IP_LOCK_MS / 60000} minutes`,
      severity: "CRITICAL",
    });
  }
}

/** Successful sign-in: forget the failure history. */
export function clearFailures(email: string) {
  const key = email.toLowerCase().trim();
  failBuckets.delete(key);
  // also trim this email out of ip buckets? not necessary; windows expire.
}

// ---------- introspection for the Security Watch page ----------

export function lockedAccounts(): Array<{ key: string; until: string }> {
  const now = Date.now();
  const out: Array<{ key: string; until: string }> = [];
  for (const [k, until] of locks) {
    if (until > now) out.push({ key: k, until: new Date(until).toISOString() });
    else locks.delete(k);
  }
  return out.sort((a, b) => (a.until < b.until ? -1 : 1));
}
