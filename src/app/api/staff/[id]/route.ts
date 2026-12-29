import { db } from "@/lib/db";
import { requireModule, apiError, AuthError, hashPassword } from "@/lib/auth";

// Staff management (any role holding the "Staff & Roles" module switch)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireModule("staff");
    const { id } = await params;
    const body = await req.json();
    const data: Record<string, unknown> = {};
    if (typeof body.active === "boolean") data.active = body.active;
    if (body.role) data.role = body.role;
    if (body.name) data.name = body.name;
    if (body.phone !== undefined) data.phone = body.phone;
    if (body.branchId !== undefined) data.branchId = body.branchId || null;
    if (body.avatarColor) data.avatarColor = body.avatarColor;
    if (body.password && String(body.password).length >= 6) data.passwordHash = hashPassword(String(body.password));
    const target = await db.user.findUnique({ where: { id } });
    if (!target) throw new AuthError("Staff not found", 404);
    if (target.role === "MANAGING_DIRECTOR" && (data.role || data.active === false)) throw new AuthError("The MD account cannot be demoted or deactivated", 403);
    // self-protection: you cannot demote or deactivate your own account
    if (target.id === user.id && (data.role || data.active === false)) throw new AuthError("You cannot change your own role or deactivate yourself", 403);
    // dynamic roles: the chosen role must exist as an editable preset
    if (data.role) {
      const preset = await db.rolePreset.findUnique({ where: { key: String(data.role) } });
      if (!preset) throw new AuthError("Pick a valid role (create it in the Role Manager first)", 400);
    }

    const updated = await db.user.update({ where: { id }, data });
    await db.notification.create({
      data: {
        userId: updated.id,
        title: data.active === false ? "Account deactivated" : data.role ? "Your role was updated" : "Account updated",
        message: data.active === false
          ? "Your staff account has been deactivated by management."
          : data.role
            ? `Your access role is now "${presetName(data.role)}". Sign out and in again to refresh your dashboard.`
            : "Your staff account was updated by management.",
        type: data.active === false ? "WARNING" : "INFO",
      },
    });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}

function presetName(roleKey: unknown): string {
  return typeof roleKey === "string" ? roleKey.replace(/_/g, " ").toLowerCase().replace(/\b\w/g, (c) => c.toUpperCase()) : "a new role";
}
