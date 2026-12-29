import { db } from "@/lib/db";
import { requireModule, apiError } from "@/lib/auth";
import { loadAcademySettings } from "@/lib/academy";

// PATCH: edit the public Fashion Academy page content from the dashboard
export async function PATCH(req: Request) {
  try {
    await requireModule("academy");
    const body = await req.json();
    const current = await loadAcademySettings();

    const data: Record<string, unknown> = {};
    for (const key of ["kicker", "heroTitle", "heroBody", "statsLine", "scholarshipsTitle", "scholarshipsBody", "ctaTitle", "ctaBody"] as const) {
      if (typeof body[key] === "string" && body[key].trim() !== "") data[key] = body[key].trim();
    }
    if (body.heroImage !== undefined) data.heroImage = body.heroImage || null;

    const settings = await db.academySettings.update({ where: { id: current.id }, data });
    return Response.json({ ok: true, settings });
  } catch (err) {
    return apiError(err);
  }
}
