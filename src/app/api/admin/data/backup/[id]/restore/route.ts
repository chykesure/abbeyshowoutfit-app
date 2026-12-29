import { requireModule, apiError } from "@/lib/auth";
import {
  actorFrom, guardDataAction, restoreBackup, DataSecurityError,
} from "@/lib/dataProtection";

export const dynamic = "force-dynamic";

// POST /api/admin/data/backup/[id]/restore — MD only, password + typed phrase,
// integrity verified, automatic safety snapshot taken first.
export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);
    const { id } = await params;
    const { password, phrase } = await req.json();
    if (phrase?.trim().toUpperCase() !== "RESTORE") {
      return Response.json({ error: 'Type RESTORE in the confirmation box to proceed. Nothing was changed.' }, { status: 400 });
    }
    await guardDataAction(user, password ?? "", "BACKUP_RESTORE", id, actor);
    const result = await restoreBackup(id, actor);
    return Response.json({ ok: true, message: `Restore complete — ${result.restored} records brought back. Safety snapshot kept on file.` });
  } catch (err) {
    if (err instanceof DataSecurityError) return Response.json({ error: err.message }, { status: err.status });
    return apiError(err);
  }
}
