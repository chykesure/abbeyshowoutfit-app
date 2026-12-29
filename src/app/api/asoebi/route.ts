import { db } from "@/lib/db";
import { apiError, AuthError } from "@/lib/auth";

function joinCode(eventName: string): string {
  const slug = eventName.replace(/[^a-zA-Z]/g, "").slice(0, 8).toUpperCase() || "GROUP";
  const rand = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `ASO-${slug}-${rand}`;
}

// POST /api/asoebi — organizer opens a group order (public, like a enquiry form)
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { eventName, eventDate, clothingType, fabricNote, colorTheme, organizerName, organizerPhone, deadline, notes } = body;
    if (!eventName || !organizerName || !organizerPhone || !clothingType) {
      throw new AuthError("Event name, clothing type, organizer name and phone are required", 400);
    }
    const group = await db.asoEbiGroup.create({
      data: {
        code: joinCode(String(eventName)),
        eventName: String(eventName).slice(0, 80),
        eventDate: eventDate ? new Date(eventDate) : null,
        clothingType,
        fabricNote: fabricNote ? String(fabricNote).slice(0, 300) : null,
        colorTheme: colorTheme ? String(colorTheme).slice(0, 80) : null,
        organizerName: String(organizerName).slice(0, 60),
        organizerPhone: String(organizerPhone).slice(0, 24),
        deadline: deadline ? new Date(deadline) : null,
        notes: notes ? String(notes).slice(0, 500) : null,
      },
    });

    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: "New Aso-Ebi group opened (Website)",
        message: `${group.organizerName} opened "${group.eventName}" (${group.clothingType}) for their event. Join code ${group.code}. Call ${group.organizerPhone} to quote the bulk price and confirm fabric arrangements.`,
        type: "INFO",
        link: "/admin/asoebi",
      },
    });

    return Response.json({ ok: true, group, message: `Your Aso-Ebi group is live. Share this join code with your members: ${group.code}` });
  } catch (err) {
    return apiError(err);
  }
}

// GET /api/asoebi?code=ASO-... — members look up a group by join code (public)
export async function GET(req: Request) {
  try {
    const url = new URL(req.url);
    const code = url.searchParams.get("code")?.trim().toUpperCase();
    if (!code) throw new AuthError("Join code required", 400);
    const group = await db.asoEbiGroup.findUnique({
      where: { code },
      include: { members: { select: { name: true, gender: true, createdAt: true } } },
    });
    if (!group) throw new AuthError("No Aso-Ebi group found with that code", 404);
    return Response.json({
      ok: true,
      group: {
        code: group.code,
        eventName: group.eventName,
        eventDate: group.eventDate,
        clothingType: group.clothingType,
        fabricNote: group.fabricNote,
        colorTheme: group.colorTheme,
        deadline: group.deadline,
        bulkPrice: group.bulkPrice,
        status: group.status,
        memberCount: group.members.length,
      },
    });
  } catch (err) {
    return apiError(err);
  }
}
