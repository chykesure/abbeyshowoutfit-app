import { db } from "@/lib/db";
import { apiError } from "@/lib/auth";
import { getClientIp, rateLimit, tooMany, logSecurityEvent } from "@/lib/security";

export async function POST(req: Request) {
  try {
    // anti-spam shield: max 5 messages per address in 10 minutes
    const ip = getClientIp(req);
    const rl = rateLimit(`contact:${ip}`, 5, 10 * 60 * 1000);
    if (!rl.ok) {
      await logSecurityEvent({ kind: "RATE_LIMITED", ip, userAgent: req.headers.get("user-agent"), detail: "Contact form throttled" });
      return tooMany(rl.retryAfterSec, "You have sent several messages already. Please wait a few minutes, or call us on +234 703 318 5865.");
    }
    const body = await req.json();
    if (!body.name || !body.email || !body.message) {
      return Response.json({ error: "Name, email and message are required" }, { status: 400 });
    }
    const message = await db.contactMessage.create({
      data: {
        name: String(body.name).slice(0, 80), email: String(body.email).slice(0, 160), phone: body.phone ? String(body.phone).slice(0, 40) : null,
        subject: body.subject ? String(body.subject).slice(0, 120) : "Website enquiry", message: String(body.message).slice(0, 4000),
      },
    });

    // fan out to the front-of-house so no website enquiry is ever missed
    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        type: "INFO",
        title: "New Website Message",
        message: `${body.name}: ${(body.subject || "Website enquiry").toString().slice(0, 60)} — open Messages to reply.`,
        link: "/admin/messages",
      },
    });

    return Response.json({ ok: true, id: message.id });
  } catch (err) {
    return apiError(err);
  }
}
