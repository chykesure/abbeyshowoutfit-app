import { db } from "@/lib/db";
import { apiError, AuthError } from "@/lib/auth";

// POST /api/asoebi/join — a member joins a group with their measurements (public)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { code, name, phone, gender, styleNote, shoulder, chest, waist, hip, sleeveLen, length } = body;
    if (!code || !name || !phone) throw new AuthError("Join code, name and phone are required", 400);
    const group = await db.asoEbiGroup.findUnique({ where: { code: String(code).trim().toUpperCase() } });
    if (!group) throw new AuthError("No Aso-Ebi group found with that code", 404);
    if (group.status !== "OPEN") throw new AuthError("This group order is closed. Contact the organizer.", 400);

    const member = await db.asoEbiMember.create({
      data: {
        groupId: group.id,
        name: String(name).slice(0, 60),
        phone: String(phone).slice(0, 24),
        gender: gender || null,
        styleNote: styleNote ? String(styleNote).slice(0, 300) : null,
        shoulder: shoulder ? Number(shoulder) : null,
        chest: chest ? Number(chest) : null,
        waist: waist ? Number(waist) : null,
        hip: hip ? Number(hip) : null,
        sleeveLen: sleeveLen ? Number(sleeveLen) : null,
        length: length ? Number(length) : null,
      },
    });

    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: `New Aso-Ebi member joined (${group.code})`,
        message: `${member.name} (${member.phone}) joined "${group.eventName}" — ${group.clothingType}. Members now: ${await db.asoEbiMember.count({ where: { groupId: group.id } })}.`,
        type: "INFO",
        link: "/admin/asoebi",
      },
    });

    return Response.json({ ok: true, member, message: `Welcome ${member.name.split(" ")[0]}! You are on the "${group.eventName}" list. The house will contact you on ${member.phone} for fitting and payment.` });
  } catch (err) {
    return apiError(err);
  }
}
