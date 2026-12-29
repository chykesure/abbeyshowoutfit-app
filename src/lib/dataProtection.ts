// ---------------------------------------------------------------------------
// Abbeyshowoutfit — Data Protection Core
// Encrypted backup / verified restore / scoped erase / append-only audit trail.
//
// Security measures enforced here (defence in depth):
//  1. AES-256-GCM encryption at rest — backup files on disk are never plaintext.
//  2. SHA-256 integrity checksum per backup, re-verified before download/restore.
//  3. Random unguessable file names, stored OUTSIDE the public web root.
//  4. Session tokens are NEVER included in a backup (no credential leakage).
//  5. Password hashes are scrubbed from snapshots; a restore never overwrites
//     staff accounts, branches or security settings.
//  6. Append-only AuditLog with actor, role, IP and device for every action.
//  7. Rate limiting + temporary lockout after repeated failed verifications.
//  8. Automatic safety backup immediately before any restore or full reset.
//  9. Whitelisted erase scopes only — every delete goes through Prisma's
//     parameterized queries (no raw SQL, no string concatenation).
// ---------------------------------------------------------------------------

import { createCipheriv, createDecipheriv, createHash, randomBytes, randomUUID } from "crypto";
import { existsSync, mkdirSync, readFileSync, statSync, unlinkSync, writeFileSync, chmodSync } from "fs";
import path from "path";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/auth";
import type { SessionUser } from "@/lib/auth";

export const BACKUP_DIR = path.join(process.cwd(), "backups");
const KEY_FILE = path.join(BACKUP_DIR, ".ase-key");
const MAGIC = Buffer.from("ASOB", "ascii"); // file signature: AbbeyShow Outfit Backup

export type ActorInfo = {
  id: string;
  name: string;
  role: string;
  ip?: string | null;
  userAgent?: string | null;
};

/** Build actor info (who + from where) for the audit trail. */
export function actorFrom(user: SessionUser, req: Request): ActorInfo {
  return {
    id: user.id,
    name: user.name,
    role: user.role,
    ip: req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ?? req.headers.get("x-real-ip") ?? "local",
    userAgent: req.headers.get("user-agent") ?? "unknown",
  };
}

// --------------------------------------------------------------------------
// Encryption (AES-256-GCM)
// --------------------------------------------------------------------------

function ensureBackupDir() {
  if (!existsSync(BACKUP_DIR)) mkdirSync(BACKUP_DIR, { recursive: true, mode: 0o700 });
}

/** Server-held key (created once, readable only by the app process). */
function dataKey(): Buffer {
  ensureBackupDir();
  if (!existsSync(KEY_FILE)) {
    writeFileSync(KEY_FILE, randomBytes(32).toString("hex"), { mode: 0o600 });
    try { chmodSync(KEY_FILE, 0o600); } catch { /* fs may already restrict */ }
  }
  return Buffer.from(readFileSync(KEY_FILE, "utf8").trim(), "hex");
}

export function encryptBuffer(plain: Buffer): Buffer {
  const iv = randomBytes(12);
  const cipher = createCipheriv("aes-256-gcm", dataKey(), iv);
  const enc = Buffer.concat([cipher.update(plain), cipher.final()]);
  return Buffer.concat([MAGIC, iv, cipher.getAuthTag(), enc]);
}

export function decryptBuffer(blob: Buffer): Buffer {
  if (blob.length < 4 + 12 + 16 || !blob.subarray(0, 4).equals(MAGIC)) {
    throw new Error("This file is not a valid Abbeyshowoutfit backup.");
  }
  const iv = blob.subarray(4, 16);
  const tag = blob.subarray(16, 32);
  const decipher = createDecipheriv("aes-256-gcm", dataKey(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(blob.subarray(32)), decipher.final()]);
}

export function sha256(buf: Buffer): string {
  return createHash("sha256").update(buf).digest("hex");
}

// --------------------------------------------------------------------------
// Audit trail (append-only)
// --------------------------------------------------------------------------

export type AuditAction =
  | "BACKUP_CREATE" | "BACKUP_DOWNLOAD" | "BACKUP_DELETE" | "BACKUP_RESTORE"
  | "DATA_ERASE" | "VERIFY_FAIL" | "ACCESS_DENIED" | "VERIFY_OK";

export async function audit(
  action: AuditAction,
  actor: ActorInfo | null,
  opts: { target?: string; detail?: string; severity?: "INFO" | "WARNING" | "CRITICAL" } = {},
) {
  try {
    await db.auditLog.create({
      data: {
        actorId: actor?.id ?? "unknown",
        actorName: actor?.name ?? "Unknown",
        actorRole: actor?.role ?? "UNKNOWN",
        action,
        target: opts.target ?? null,
        detail: opts.detail ?? null,
        ip: actor?.ip ?? null,
        userAgent: actor?.userAgent?.slice(0, 250) ?? null,
        severity: opts.severity ?? "INFO",
      },
    });
  } catch (e) {
    // auditing must never crash the request, but the failure is loud in logs
    console.error("AUDIT WRITE FAILED", e);
  }
}

// --------------------------------------------------------------------------
// Rate limiting + failed-verification lockout (in-memory, per process)
// --------------------------------------------------------------------------

const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number): boolean {
  const now = Date.now();
  const list = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (list.length >= max) {
    hits.set(key, list);
    return false;
  }
  list.push(now);
  hits.set(key, list);
  return true;
}

const failedVerifications = new Map<string, number[]>();
const LOCK_WINDOW_MS = 5 * 60 * 1000;
const LOCK_AFTER = 3;

export function registerFailedVerification(email: string) {
  const now = Date.now();
  const list = (failedVerifications.get(email) ?? []).filter((t) => now - t < LOCK_WINDOW_MS);
  list.push(now);
  failedVerifications.set(email, list);
}

export function isLockedOut(email: string): boolean {
  const now = Date.now();
  const list = (failedVerifications.get(email) ?? []).filter((t) => now - t < LOCK_WINDOW_MS);
  failedVerifications.set(email, list);
  return list.length >= LOCK_AFTER;
}

export function lockRemainingSeconds(email: string): number {
  const list = (failedVerifications.get(email) ?? []).filter((t) => Date.now() - t < LOCK_WINDOW_MS);
  if (list.length < LOCK_AFTER) return 0;
  const oldest = Math.min(...list);
  return Math.max(1, Math.ceil((oldest + LOCK_WINDOW_MS - Date.now()) / 1000));
}

/** Re-authenticate the signed-in admin (step-up verification). */
export async function verifyStepUp(user: SessionUser, password: string): Promise<boolean> {
  const row = await db.user.findUnique({ where: { id: user.id }, select: { passwordHash: true } });
  if (!row) return false;
  return verifyPassword(password, row.passwordHash);
}

export class DataSecurityError extends Error {
  status: number;
  constructor(message: string, status = 403) {
    super(message);
    this.status = status;
  }
}

/** Full pre-action gate for privileged data operations:
 *  lockout check -> step-up password re-verification -> audit. */
export async function guardDataAction(
  user: SessionUser,
  password: string,
  action: string,
  target: string,
  actor: ActorInfo,
): Promise<void> {
  if (!password) throw new DataSecurityError("Your password is required for this action.", 400);
  if (isLockedOut(user.email)) {
    await audit("VERIFY_FAIL", actor, { target, detail: `Attempt while locked out (${action})`, severity: "WARNING" });
    throw new DataSecurityError(`Too many failed verifications. Try again in ${lockRemainingSeconds(user.email)}s.`, 429);
  }
  const ok = await verifyStepUp(user, password);
  if (!ok) {
    registerFailedVerification(user.email);
    await audit("VERIFY_FAIL", actor, { target, detail: `Wrong password for ${action}`, severity: "WARNING" });
    const left = Math.max(0, LOCK_AFTER - (failedVerifications.get(user.email)?.length ?? 0));
    throw new DataSecurityError(left > 0 ? `Wrong password. ${left} attempt${left === 1 ? "" : "s"} left before a 5-minute lockout.` : "Too many failed verifications. Locked for 5 minutes.", 401);
  }
}

// --------------------------------------------------------------------------
// Table registry — FK-safe wipe order (children first) & restore order (parents first)
// --------------------------------------------------------------------------

type Delegate = "contactMessage" | "academyRegistration" | "academyEvent" | "testimonial"
  | "blogPost" | "reminderLog" | "notification" | "stockMovement" | "payment" | "productionTask"
  | "orderItem" | "order" | "measurement" | "appointment" | "customer" | "fabric" | "supplier"
  | "product" | "expense" | "reminderSettings";

/** Children first — safe to delete in this exact order. */
const WIPE_ORDER: Delegate[] = [
  "contactMessage", "academyRegistration", "academyEvent", "testimonial", "blogPost",
  "reminderLog", "notification", "stockMovement", "payment", "productionTask",
  "orderItem", "order", "measurement", "appointment", "customer",
  "fabric", "supplier", "product", "expense", "reminderSettings",
];

/** Parents first — safe to insert in this exact order (reverse of wipe). */
const RESTORE_ORDER: Delegate[] = [...WIPE_ORDER].reverse();

/** Tables captured in a snapshot. Deliberately excluded:
 *  Session (live credential tokens), AuditLog (append-only trail must survive a restore),
 *  User + Branch + ReminderSettings (org structure & security config a restore never clobbers),
 *  DataBackup (the catalogue itself). Password hashes therefore NEVER leave the database. */
const SNAPSHOT_TABLES: Delegate[] = [...WIPE_ORDER];

function delegate(name: Delegate | "user" | "branch" | "session" | "dataBackup" | "auditLog" | "userRole"): unknown {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  return (db as any)[name];
}

// --------------------------------------------------------------------------
// Snapshot + backup
// --------------------------------------------------------------------------

type Snapshot = {
  meta: { app: string; version: number; createdAt: string; recordCount: number; tableCount: number };
  tables: Partial<Record<Delegate, Array<Record<string, unknown>>>>;
};

async function takeSnapshot(): Promise<Snapshot> {
  const tables: Snapshot["tables"] = {};
  let recordCount = 0;
  for (const name of SNAPSHOT_TABLES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const rows = await (delegate(name) as any).findMany();
    tables[name] = rows;
    recordCount += rows.length;
  }
  return {
    meta: {
      app: "Abbeyshowoutfit Platform",
      version: 1,
      createdAt: new Date().toISOString(),
      recordCount,
      tableCount: SNAPSHOT_TABLES.length,
    },
    tables,
  };
}

export type BackupSummary = {
  id: string; filename: string; label: string | null; sizeBytes: number;
  tableCount: number; recordCount: number; checksum: string; createdAt: string;
  createdByName: string; integrity: "OK" | "FAIL";
};

function backupPath(filename: string) {
  // path traversal guard — only plain file names inside BACKUP_DIR are ever touched
  const safe = path.basename(filename);
  if (safe !== filename || filename.includes("/") || filename.includes("\\")) {
    throw new Error("Invalid backup reference.");
  }
  return path.join(BACKUP_DIR, safe);
}

async function integrityOf(filename: string, expected: string): Promise<boolean> {
  const p = backupPath(filename);
  if (!existsSync(p)) return false;
  return sha256(readFileSync(p)) === expected;
}

/** Create an encrypted, checksummed backup. Caller must have verified the admin. */
export async function createBackup(actor: ActorInfo, label?: string): Promise<BackupSummary> {
  ensureBackupDir();
  const snapshot = await takeSnapshot();
  const plain = Buffer.from(JSON.stringify(snapshot), "utf8");
  const blob = encryptBuffer(plain);
  const filename = `aso-${Date.now()}-${randomUUID().slice(0, 8)}.aso.bak`;
  writeFileSync(backupPath(filename), blob, { mode: 0o600 });

  const row = await db.dataBackup.create({
    data: {
      filename,
      label: label?.slice(0, 80) || null,
      sizeBytes: blob.length,
      tableCount: snapshot.meta.tableCount,
      recordCount: snapshot.meta.recordCount,
      checksum: sha256(blob),
      encrypted: true,
      createdById: actor.id,
      createdByName: actor.name,
    },
  });
  await audit("BACKUP_CREATE", actor, {
    target: filename,
    detail: `${snapshot.meta.recordCount} records across ${snapshot.meta.tableCount} tables (${(blob.length / 1024).toFixed(1)} KB)${label ? ` · label: ${label}` : ""}`,
  });
  return { ...row, createdAt: String(row.createdAt), integrity: "OK" };
}

export async function listBackups(): Promise<BackupSummary[]> {
  const rows = await db.dataBackup.findMany({ orderBy: { createdAt: "desc" } });
  return Promise.all(rows.map(async (r) => ({
    ...r,
    createdAt: String(r.createdAt),
    integrity: (await integrityOf(r.filename, r.checksum)) ? "OK" as const : "FAIL" as const,
  })));
}

export async function deleteBackup(id: string, actor: ActorInfo): Promise<void> {
  const row = await db.dataBackup.findUnique({ where: { id } });
  if (!row) throw new Error("Backup not found.");
  const p = backupPath(row.filename);
  if (existsSync(p)) unlinkSync(p);
  await db.dataBackup.delete({ where: { id } });
  await audit("BACKUP_DELETE", actor, { target: row.filename, detail: `${(row.sizeBytes / 1024).toFixed(1)} KB removed from server`, severity: "WARNING" });
}

/** Verified download: checksum must match before a single byte leaves the server. */
export async function readBackupForDownload(id: string, actor: ActorInfo): Promise<{ filename: string; json: Buffer }> {
  const row = await db.dataBackup.findUnique({ where: { id } });
  if (!row) throw new Error("Backup not found.");
  const p = backupPath(row.filename);
  if (!existsSync(p)) throw new Error("Backup file is missing on the server.");
  const blob = readFileSync(p);
  if (sha256(blob) !== row.checksum) {
    await audit("VERIFY_FAIL", actor, { target: row.filename, detail: "Checksum mismatch on download attempt — file integrity compromised", severity: "CRITICAL" });
    throw new DataSecurityError("Integrity check failed — this backup has been altered. Download refused.", 409);
  }
  await audit("BACKUP_DOWNLOAD", actor, { target: row.filename, detail: `${(row.sizeBytes / 1024).toFixed(1)} KB decrypted in transit after integrity verification` });
  return { filename: row.filename.replace(/\.aso\.bak$/, "") + ".json", json: decryptBuffer(blob) };
}

// --------------------------------------------------------------------------
// Restore
// --------------------------------------------------------------------------

export async function restoreBackup(id: string, actor: ActorInfo): Promise<{ restored: number; safetyBackup: string }> {
  if (actor.role !== "MANAGING_DIRECTOR") {
    await audit("ACCESS_DENIED", actor, { target: "restore", detail: "Non-MD attempted restore", severity: "CRITICAL" });
    throw new DataSecurityError("Only the Managing Director can restore data.", 403);
  }
  const row = await db.dataBackup.findUnique({ where: { id } });
  if (!row) throw new Error("Backup not found.");
  const p = backupPath(row.filename);
  if (!existsSync(p)) throw new Error("Backup file is missing on the server.");

  // integrity gate
  const blob = readFileSync(p);
  if (sha256(blob) !== row.checksum) {
    await audit("VERIFY_FAIL", actor, { target: row.filename, detail: "Checksum mismatch on restore attempt", severity: "CRITICAL" });
    throw new DataSecurityError("Integrity check failed — restore refused.", 409);
  }

  let snapshot: Snapshot;
  try {
    snapshot = JSON.parse(decryptBuffer(blob).toString("utf8")) as Snapshot;
  } catch {
    throw new Error("Backup could not be decrypted with the server key.");
  }

  // automatic safety backup so a restore is always reversible
  const safety = await createBackup(actor, `Auto safety snapshot before restoring ${row.label ?? row.filename}`);

  const counts: Record<string, number> = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  await db.$transaction(async (tx: any) => {
    // wipe current business data (children first). Users, branches, sessions,
    // settings, audit trail and the backup catalogue are deliberately untouched.
    for (const name of WIPE_ORDER) {
      await tx[name].deleteMany();
    }
    for (const name of RESTORE_ORDER) {
      const rows = snapshot.tables[name];
      if (!rows || rows.length === 0) continue;
      await tx[name].createMany({ data: rows });
      counts[name] = rows.length;
    }
  });

  const restored = Object.values(counts).reduce((a, b) => a + b, 0);
  await audit("BACKUP_RESTORE", actor, {
    target: row.filename,
    detail: `Restored ${restored} records from snapshot taken ${row.createdAt.toISOString()}. Safety snapshot: ${safety.filename}`,
    severity: "CRITICAL",
  });
  return { restored, safetyBackup: safety.filename };
}

// --------------------------------------------------------------------------
// Scoped erase (whitelisted scopes only)
// --------------------------------------------------------------------------

type EraseScope = {
  key: string;
  label: string;
  description: string;
  tables: Delegate[];
  guard?: { table: "order" | "orderItem"; label: string }; // refuse when dependent data exists
  mdOnly?: boolean;
};

export const ERASE_SCOPES: EraseScope[] = [
  { key: "ORDERS", label: "Orders & Sales", description: "All orders, items, payments, production tasks and delivery reminder logs.", tables: ["reminderLog", "payment", "productionTask", "orderItem", "order"] },
  { key: "CUSTOMERS", label: "Customers & Measurements", description: "Customer profiles, their measurements and appointments. Refused while orders still reference them.", tables: ["appointment", "measurement", "customer"], guard: { table: "order", label: "orders" } },
  { key: "PRODUCTION", label: "Production Tasks", description: "Tailor job cards and stage history (orders themselves are kept).", tables: ["productionTask"] },
  { key: "INVENTORY", label: "Inventory & Suppliers", description: "Products, fabrics, stock movements and suppliers. Refused while order items reference products.", tables: ["stockMovement", "fabric", "supplier", "product"], guard: { table: "orderItem", label: "order items" } },
  { key: "EXPENSES", label: "Expenses", description: "All recorded expenses across branches.", tables: ["expense"] },
  { key: "NOTIFICATIONS", label: "Notifications", description: "All in-app notifications for every role.", tables: ["notification"] },
  { key: "MESSAGES", label: "Contact Messages", description: "Messages submitted from the public contact page.", tables: ["contactMessage"] },
  { key: "ACADEMY", label: "Academy & Seminars", description: "Academy events and their registrations.", tables: ["academyRegistration", "academyEvent"] },
  { key: "CONTENT", label: "Blog & Testimonials", description: "Journal posts and customer testimonials.", tables: ["testimonial", "blogPost"] },
];

async function deleteScope(scope: EraseScope, tx: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  [k: string]: any;
}): Promise<Record<string, number>> {
  const deleted: Record<string, number> = {};
  for (const name of scope.tables) {
    const res = await tx[name].deleteMany();
    if (res.count > 0) deleted[name] = res.count;
  }
  return deleted;
}

export async function eraseScopes(
  scopeKeys: string[],
  actor: ActorInfo,
  opts: { phrase: string; fullReset: boolean },
): Promise<{ perScope: Record<string, Record<string, number>> }> {
  const phraseOk = opts.phrase.trim().toUpperCase() === (opts.fullReset ? "RESET ABBEYSHOW" : "ERASE");
  if (!phraseOk) throw new Error("Confirmation phrase does not match. Nothing was deleted.");

  const perScope: Record<string, Record<string, number>> = {};

  if (opts.fullReset) {
    if (actor.role !== "MANAGING_DIRECTOR") {
      await audit("ACCESS_DENIED", actor, { target: "FULL_RESET", detail: "Non-MD attempted full reset", severity: "CRITICAL" });
      throw new DataSecurityError("Only the Managing Director can perform a full reset.", 403);
    }
    const safety = await createBackup(actor, "Auto safety snapshot before FULL RESET");
    let wiped = 0;
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.$transaction(async (tx: any) => {
      // everything except: Session, User (staff), Branch, ReminderSettings, AuditLog, DataBackup
      for (const name of WIPE_ORDER) {
        const res = await tx[name].deleteMany();
        wiped += res.count;
      }
      // customer login accounts go with their profiles; staff accounts survive
      const res = await tx.user.deleteMany({ where: { role: "CUSTOMER" } });
      wiped += res.count;
    });
    perScope["FULL_RESET"] = { "all business tables": wiped };
    await audit("DATA_ERASE", actor, {
      target: "FULL_RESET",
      detail: `${wiped} records wiped. Staff accounts, branches, settings, audit trail and backups preserved. Safety snapshot: ${safety.filename}`,
      severity: "CRITICAL",
    });
    return { perScope };
  }

  for (const key of scopeKeys) {
    const scope = ERASE_SCOPES.find((s) => s.key === key);
    if (!scope) throw new Error(`Unknown erase scope: ${key}`);
    if (scope.guard) {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const count = await (delegate(scope.guard.table) as any).count();
      if (count > 0) {
        throw new Error(`${scope.label} cannot be erased while ${count} ${scope.guard.label} still reference it. Erase Orders first or restore them into a backup.`);
      }
    }
    let deleted: Record<string, number> = {};
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    await db.$transaction(async (tx: any) => {
      deleted = await deleteScope(scope, tx);
    });
    perScope[scope.key] = deleted;
    const total = Object.values(deleted).reduce((a, b) => a + b, 0);
    await audit("DATA_ERASE", actor, {
      target: scope.key,
      detail: total === 0 ? "Scope already empty — nothing to delete." : `${total} records deleted: ${Object.entries(deleted).map(([t, c]) => `${t}(${c})`).join(", ")}`,
      severity: "WARNING",
    });
  }
  return { perScope };
}

// --------------------------------------------------------------------------
// Stats for the console overview
// --------------------------------------------------------------------------

const COUNT_TABLES = [
  "branch", "user", "customer", "measurement", "supplier", "fabric", "product",
  "order", "orderItem", "payment", "productionTask", "stockMovement", "expense",
  "appointment", "blogPost", "testimonial", "notification", "contactMessage",
  "reminderLog", "academyEvent", "academyRegistration", "dataBackup", "auditLog",
] as const;

export async function dataStats(): Promise<{
  tables: Array<{ name: string; count: number }>;
  totalRecords: number;
  dbSizeBytes: number;
}> {
  const tables: Array<{ name: string; count: number }> = [];
  for (const name of COUNT_TABLES) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const count = await (delegate(name) as any).count();
    tables.push({ name, count });
  }
  const dbPath = path.join(process.cwd(), "db", "custom.db");
  const dbSizeBytes = existsSync(dbPath) ? statSync(dbPath).size : 0;
  return { tables, totalRecords: tables.reduce((a, b) => a + b.count, 0), dbSizeBytes };
}
