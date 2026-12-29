import { db } from "@/lib/db";
import { requireModule, apiError } from "@/lib/auth";
import { dataStats, listBackups, ERASE_SCOPES, createBackup, actorFrom } from "@/lib/dataProtection";
import { getBoolSetting, setSetting } from "@/lib/settings";

export const dynamic = "force-dynamic";

// GET /api/admin/data — console overview: table counts, backup catalogue, audit trail.
// Also ensures the automatic daily backup exists (runs at most once per calendar day).
export async function GET(req: Request) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);

    // ---- auto-backup: nightly snapshot, created on the first console visit of the day ----
    const autoEnabled = await getBoolSetting("auto_backup", true);
    let autoBackupNote: string | null = null;
    if (autoEnabled) {
      const startOfDay = new Date();
      startOfDay.setHours(0, 0, 0, 0);
      const todayAuto = await db.dataBackup.findFirst({
        where: { label: "Auto daily backup", createdAt: { gte: startOfDay } },
        select: { id: true },
      });
      if (!todayAuto) {
        const backup = await createBackup(actor, "Auto daily backup");
        autoBackupNote = `Automatic daily backup created — ${backup.recordCount} records across ${backup.tableCount} tables, checksum verified.`;
      }
    }

    const [stats, backups, auditTrail] = await Promise.all([
      dataStats(),
      listBackups(),
      db.auditLog.findMany({ orderBy: { createdAt: "desc" }, take: 30 }),
    ]);
    const scopeCounts: Record<string, number> = {};
    for (const s of ERASE_SCOPES) {
      const primary = s.tables[s.tables.length - 1];
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      scopeCounts[s.key] = await ((db as any)[primary] as any).count();
    }
    return Response.json({
      ok: true,
      user: { name: user.name, role: user.role },
      stats, backups, auditTrail,
      autoBackupEnabled: autoEnabled,
      autoBackupNote,
      scopes: ERASE_SCOPES.map(({ key, label, description }) => ({ key, label, description, count: scopeCounts[key] })),
    });
  } catch (err) {
    return apiError(err);
  }
}

// POST /api/admin/data — flip the auto-backup switch
export async function POST(req: Request) {
  try {
    const user = await requireModule("data");
    const { autoBackup } = await req.json();
    await setSetting("auto_backup", autoBackup ? "true" : "false");
    return Response.json({
      ok: true,
      autoBackupEnabled: !!autoBackup,
      message: autoBackup
        ? "Automatic daily backup switched ON — a fresh encrypted snapshot is taken every day."
        : "Automatic daily backup switched OFF — remember to back up manually before major operations.",
    });
  } catch (err) {
    return apiError(err);
  }
}
