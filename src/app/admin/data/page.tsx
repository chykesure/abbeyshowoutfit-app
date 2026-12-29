import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { dataStats, listBackups, ERASE_SCOPES } from "@/lib/dataProtection";
import { getBoolSetting } from "@/lib/settings";
import { EmptyState } from "@/components/ui";
import { DatabaseBackup } from "lucide-react";
import DataConsole from "./DataConsole";

export const dynamic = "force-dynamic";
export const metadata = { title: "Data Management" };

export default async function AdminDataPage() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "data")) {
    return <EmptyState title="Access restricted" hint="Data Management is locked to the Managing Director and General Manager. Every attempt to open it would appear in the audit trail." />;
  }

  const [stats, backups, autoBackupEnabled] = await Promise.all([
    dataStats(),
    listBackups(),
    getBoolSetting("auto_backup", true),
  ]);
  const auditRows = await db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 });
  const auditTrail = auditRows.map((a) => ({ ...a, createdAt: a.createdAt.toISOString() }));

  const scopeCounts: Record<string, number> = {};
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  for (const s of ERASE_SCOPES) {
    const primary = s.tables[s.tables.length - 1];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    scopeCounts[s.key] = await ((db as any)[primary] as any).count();
  }

  return (
    <div>
      <div>
        <p className="kicker">System Protection</p>
        <h1 className="mt-1 flex items-center gap-3 font-serif text-3xl font-black text-ivory">Data <span className="gold-text">Management</span> <DatabaseBackup size={22} className="text-gold-400" /></h1>
        <p className="mt-2 max-w-3xl text-sm leading-relaxed text-white/55">
          Backup, restore and erase the platform&apos;s data under full cybersecurity control: AES-256-GCM encryption at rest, SHA-256 integrity verification before every download or restore, password re-verification on every action, rate limiting with lockout, whitelisted erase scopes and an append-only audit trail that records who did what, when and from where.
        </p>
      </div>

      <div className="mt-8">
        <DataConsole
          stats={stats}
          backups={backups}
          auditTrail={auditTrail}
          scopes={ERASE_SCOPES.map(({ key, label, description }) => ({ key, label, description, count: scopeCounts[key] ?? 0 }))}
          role={user.role}
          autoBackupEnabled={autoBackupEnabled}
        />
      </div>
    </div>
  );
}
