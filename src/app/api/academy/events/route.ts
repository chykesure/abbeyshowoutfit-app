import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

// Academy: create a seminar / workshop / course
export async function POST(req: Request) {
  try {
    await requireModule("academy");
    const body = await req.json();
    if (!body.title || !body.description || !body.startDate) throw new AuthError("Title, description and start date are required", 400);
    const event = await db.academyEvent.create({
      data: {
        title: body.title,
        type: ["SEMINAR", "WORKSHOP", "COURSE"].includes(body.type) ? body.type : "WORKSHOP",
        mode: ["PHYSICAL", "VIRTUAL", "HYBRID"].includes(body.mode) ? body.mode : "PHYSICAL",
        description: body.description,
        facilitator: body.facilitator || "Abbeyshowoutfit Faculty",
        fee: Math.max(0, parseFloat(body.fee) || 0),
        capacity: Math.max(1, parseInt(body.capacity) || 50),
        startDate: new Date(body.startDate),
        endDate: body.endDate ? new Date(body.endDate) : null,
        location: body.location || null,
        image: body.image || null,
        active: true,
      },
    });
    return Response.json({ ok: true, event });
  } catch (err) {
    return apiError(err);
  }
}
