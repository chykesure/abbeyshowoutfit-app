import { db } from "@/lib/db";
import { PERMISSIONS, ROLE_LABELS, STAFF_ROLES } from "./permissions";

/**
 * Seed the 8 built-in staff roles as editable RolePreset rows and keep them
 * in sync. `update: {}` on purpose — once a role exists, admin customisations
 * of its module switches are never overwritten by this seeding.
 */
export async function ensureSystemRoles() {
  for (const key of STAFF_ROLES) {
    await db.rolePreset.upsert({
      where: { key },
      update: {},
      create: { key, name: ROLE_LABELS[key], isSystem: true, modules: JSON.stringify(PERMISSIONS[key]) },
    });
  }
}

/** Turn a display name into a stable role key, e.g. "HR Manager" -> HR_MANAGER */
export function roleKeyFromName(name: string): string {
  const base = name.toUpperCase().replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "").slice(0, 40);
  return base || "CUSTOM_ROLE";
}

/** Roles a user may be assigned in the staff forms: seeded system roles + custom roles */
export async function assignableRoles() {
  await ensureSystemRoles();
  const presets = await db.rolePreset.findMany({
    orderBy: [{ isSystem: "desc" }, { name: "asc" }],
    select: { id: true, key: true, name: true, isSystem: true, modules: true, description: true, createdAt: true },
  });
  return presets;
}
