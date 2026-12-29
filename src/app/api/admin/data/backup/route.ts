import { requireModule, apiError } from "@/lib/auth";
import {
  actorFrom, guardDataAction, createBackup, deleteBackup, rateLimit, DataSecurityError,
} from "@/lib/dataProtection";

export const dynamic = "force-dynamic";

// POST /api/admin/data/backup — create an encrypted backup (password re-verification)
export async function POST(req: Request) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);
    if (!rateLimit(`backup:${user.id}`, 5, 10 * 60 * 1000)) {
      return Response.json({ error: "Backup rate limit reached — maximum 5 backups per 10 minutes." }, { status: 429 });
    }
    const { password, label } = await req.json();
    await guardDataAction(user, password ?? "", "BACKUP_CREATE", label || "unnamed", actor);
    const backup = await createBackup(actor, label);
    return Response.json({ ok: true, backup, message: `Encrypted backup created — ${backup.recordCount} records, checksum verified.` });
  } catch (err) {
    if (err instanceof DataSecurityError) return Response.json({ error: err.message }, { status: err.status });
    return apiError(err);
  }
}

// DELETE /api/admin/data/backup — remove a backup file + catalogue row (password re-verification)
export async function DELETE(req: Request) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);
    const { id, password } = await req.json();
    await guardDataAction(user, password ?? "", "BACKUP_DELETE", id, actor);
    await deleteBackup(id, actor);
    return Response.json({ ok: true, message: "Backup deleted from the server." });
  } catch (err) {
    if (err instanceof DataSecurityError) return Response.json({ error: err.message }, { status: err.status });
    return apiError(err);
  }
}
