import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { MODULE_LABELS, type ModuleKey } from "@/lib/permissions";
import { ensureSystemRoles, roleKeyFromName } from "@/lib/roles";

/** List every role (system + custom) with its module switches and staff count */
export async function GET() {
  try {
    await requireModule("staff");
    await ensureSystemRoles();
    const [roles, counts] = await Promise.all([
      db.rolePreset.findMany({ orderBy: [{ isSystem: "desc" }, { name: "asc" }] }),
      db.user.groupBy({ by: ["role"], where: { active: true, role: { not: "CUSTOMER" } }, _count: { _all: true } }),
    ]);
    const countMap: Record<string, number> = {};
    for (const c of counts) countMap[c.role] = c._count._all;
    return Response.json({
      roles: roles.map((r) => ({
        id: r.id, key: r.key, name: r.name, description: r.description,
        isSystem: r.isSystem, modules: JSON.parse(r.modules) as ModuleKey[],
        staffCount: countMap[r.key] ?? 0,
      })),
    });
  } catch (err) {
    return apiError(err);
  }
}

/** Create a brand-new custom role with any combination of module switches */
export async function POST(req: Request) {
  try {
    await requireModule("staff");
    const body = await req.json();
    const name = String(body.name ?? "").trim();
    if (name.length < 2 || name.length > 40) throw new AuthError("Role name must be 2-40 characters", 400);
    const modules = Array.isArray(body.modules) ? body.modules : [];
    for (const m of modules) if (!(m in MODULE_LABELS)) throw new AuthError(`Unknown module: ${m}`, 400);
    if (modules.length === 0) throw new AuthError("Pick at least one module for this role", 400);

    // unique key derived from the name
    let key = roleKeyFromName(name);
    let n = 2;
    while (await db.rolePreset.findUnique({ where: { key } })) key = `${roleKeyFromName(name)}_${n++}`;

    const role = await db.rolePreset.create({
      data: {
        key, name,
        description: body.description ? String(body.description).slice(0, 200) : null,
        isSystem: false,
        modules: JSON.stringify([...new Set(modules)]),
      },
    });
    return Response.json({ ok: true, role: { ...role, modules: JSON.parse(role.modules) } });
  } catch (err) {
    return apiError(err);
  }
}
