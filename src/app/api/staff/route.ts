import { db } from "@/lib/db";
import { requireModule, apiError, AuthError, hashPassword } from "@/lib/auth";

// Onboard a new staff member (any role holding the "Staff & Roles" module switch)
export async function POST(req: Request) {
  try {
    const staff = await requireModule("staff");
    const body = await req.json();
    if (!body.name || !body.email || !body.role) throw new AuthError("Name, email and role are required", 400);
    // dynamic roles: any role created in the Role Manager can be assigned here
    const preset = await db.rolePreset.findUnique({ where: { key: String(body.role) } });
    if (!preset) throw new AuthError("Pick a valid role (create it in the Role Manager first)", 400);
    const email = String(body.email).toLowerCase();
    const exists = await db.user.findUnique({ where: { email } });
    if (exists) throw new AuthError("A user with this email already exists", 400);
    const user = await db.user.create({
      data: {
        email,
        name: body.name,
        phone: body.phone || null,
        role: body.role,
        branchId: body.branchId || staff.branchId,
        avatarColor: body.avatarColor || "#D4A017",
        passwordHash: hashPassword(body.password || "abbey2025"),
      },
      select: { id: true, name: true, email: true, role: true },
    });
    return Response.json({ ok: true, user, note: "Default password is abbey2025 unless one was provided" });
  } catch (err) {
    return apiError(err);
  }
}
