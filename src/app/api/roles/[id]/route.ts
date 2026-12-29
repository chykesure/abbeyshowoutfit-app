import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { MODULE_LABELS, type ModuleKey } from "@/lib/permissions";

// roles whose editors can lock themselves (and everyone) out of staff management
const LOCKOUT_ROLES = ["MANAGING_DIRECTOR", "GENERAL_MANAGER"];
const LOCKOUT_MINIMUM: ModuleKey[] = ["staff", "dashboard"];

/** Edit a role: rename, rewrite description, or flip any module switch */
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("staff");
    const { id } = await params;
    const role = await db.rolePreset.findUnique({ where: { id } });
    if (!role) throw new AuthError("Role not found", 404);

    const body = await req.json();
    const data: Record<string, unknown> = {};

    if (body.name !== undefined) {
      const name = String(body.name).trim();
      if (name.length < 2 || name.length > 40) throw new AuthError("Role name must be 2-40 characters", 400);
      data.name = name;
    }
    if (body.description !== undefined) {
      data.description = body.description ? String(body.description).slice(0, 200) : null;
    }
    if (body.modules !== undefined) {
      if (!Array.isArray(body.modules)) throw new AuthError("modules must be a list", 400);
      const modules: ModuleKey[] = [];
      for (const m of body.modules) {
        if (!(m in MODULE_LABELS)) throw new AuthError(`Unknown module: ${m}`, 400);
        modules.push(m as ModuleKey);
      }
      // anti-lockout: MD / GM must always keep staff + dashboard switches
      if (LOCKOUT_ROLES.includes(role.key)) {
        for (const need of LOCKOUT_MINIMUM) {
          if (!modules.includes(need)) {
            throw new AuthError(`The ${role.name} role must always keep "${MODULE_LABELS[need]}" — this guard prevents the business from being locked out of its own system.`, 400);
          }
        }
      }
      if (modules.length === 0) throw new AuthError("A role needs at least one module", 400);
      data.modules = JSON.stringify([...new Set(modules)]);
    }

    const updated = await db.rolePreset.update({ where: { id }, data });
    return Response.json({ ok: true, role: { ...updated, modules: JSON.parse(updated.modules) } });
  } catch (err) {
    return apiError(err);
  }
}

/** Delete a custom role (system roles are permanent; roles still in use cannot be deleted) */
export async function DELETE(_req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("staff");
    const { id } = await params;
    const role = await db.rolePreset.findUnique({ where: { id } });
    if (!role) throw new AuthError("Role not found", 404);
    if (role.isSystem) throw new AuthError("Built-in roles cannot be deleted — you can only adjust their module switches", 400);
    const inUse = await db.user.count({ where: { role: role.key } });
    if (inUse > 0) throw new AuthError(`${inUse} staff member(s) still hold this role. Reassign them first.`, 400);
    await db.rolePreset.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
