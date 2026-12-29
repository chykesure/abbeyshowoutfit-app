import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { MODULE_LABELS, type ModuleKey } from "@/lib/permissions";

/**
 * Per-staff fine-tuning on top of their role:
 *   grants  = extra modules the role does not normally include
 *   revokes = role modules personally withheld from this staff member
 */
export async function PUT(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const editor = await requireModule("staff");
    const { id } = await params;
    const target = await db.user.findUnique({ where: { id } });
    if (!target) throw new AuthError("Staff member not found", 404);
    if (target.role === "CUSTOMER") throw new AuthError("Permission overrides apply to staff accounts only", 400);
    if (target.id === editor.id) throw new AuthError("You cannot adjust your own access — ask another manager", 403);
    if (target.role === "MANAGING_DIRECTOR") throw new AuthError("The Managing Director always keeps full access", 403);

    const body = await req.json();
    const grants: ModuleKey[] = [];
    const revokes: ModuleKey[] = [];
    for (const m of Array.isArray(body.grants) ? body.grants : []) {
      if (!(m in MODULE_LABELS)) throw new AuthError(`Unknown module: ${m}`, 400);
      grants.push(m as ModuleKey);
    }
    for (const m of Array.isArray(body.revokes) ? body.revokes : []) {
      if (!(m in MODULE_LABELS)) throw new AuthError(`Unknown module: ${m}`, 400);
      revokes.push(m as ModuleKey);
    }

    await db.user.update({
      where: { id },
      data: {
        permAdd: grants.length ? JSON.stringify([...new Set(grants)]) : null,
        permRemove: revokes.length ? JSON.stringify([...new Set(revokes)]) : null,
      },
    });
    return Response.json({ ok: true, grants, revokes });
  } catch (err) {
    return apiError(err);
  }
}
