import { db } from "@/lib/db";
import { apiError } from "@/lib/auth";
import { getClientIp, rateLimit, tooMany } from "@/lib/security";

export async function POST(req: Request) {
  try {
    // anti-spam shield: max 5 registrations per address in 10 minutes
    const ip = getClientIp(req);
    const rl = rateLimit(`acadreg:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.ok) return tooMany(rl.retryAfterSec, "Too many registrations from this address. Please wait a few minutes.");
    const body = await req.json();
    if (!body.name || !body.email || !body.phone) {
      return Response.json({ error: "Name, email and phone are required" }, { status: 400 });
    }
    const event = await db.academyEvent.findUnique({ where: { id: body.eventId } });
    if (!event) return Response.json({ error: "Event not found" }, { status: 404 });
    const count = await db.academyRegistration.count({ where: { eventId: event.id } });
    if (count >= event.capacity) return Response.json({ error: "This cohort is fully booked" }, { status: 400 });

    await db.academyRegistration.create({
      data: { eventId: event.id, name: body.name, email: body.email, phone: body.phone },
    });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
