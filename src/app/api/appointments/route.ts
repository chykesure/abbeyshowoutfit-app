import { db } from "@/lib/db";
import { getSessionUser, apiError, AuthError } from "@/lib/auth";
import { COMPANY } from "@/lib/utils";

// POST /api/appointments — public booking: fittings, consultations, measurements,
// delivery and virtual (video) consultations for diaspora clients
export async function POST(req: Request) {
  try {
    const body = await req.json();
    const { type, date, time, branchId, name, phone, email, notes } = body;
    if (!type || !date || !name || !phone) throw new AuthError("Type, date, name and phone are required", 400);
    if (!["FITTING", "CONSULTATION", "MEASUREMENT", "DELIVERY", "VIRTUAL"].includes(type)) {
      throw new AuthError("Unknown appointment type", 400);
    }

    // find-or-create the customer by phone (or email if the phone is new but email matches)
    let cust = await db.customer.findFirst({ where: { phone: String(phone) } });
    if (!cust && email) cust = await db.customer.findFirst({ where: { email: String(email).toLowerCase() } });
    const session = await getSessionUser();
    if (!cust) {
      cust = await db.customer.create({
        data: {
          name: String(name).slice(0, 60),
          phone: String(phone).slice(0, 24),
          email: email ? String(email).toLowerCase() : undefined,
          userId: session?.role === "CUSTOMER" ? session.id : undefined,
        },
      });
    }

    const appointment = await db.appointment.create({
      data: {
        customerId: cust.id,
        type,
        date: new Date(date),
        time: time ? String(time).slice(0, 12) : null,
        branchId: branchId || null,
        notes: notes ? String(notes).slice(0, 500) : null,
      },
    });

    await db.notification.create({
      data: {
        role: "MANAGING_DIRECTOR,GENERAL_MANAGER,BRANCH_MANAGER,SALES_OFFICER",
        title: `New ${type === "VIRTUAL" ? "virtual consultation" : type.toLowerCase()} booking (Website)`,
        message: `${cust.name} (${cust.phone}) booked a ${type.toLowerCase()} on ${new Date(date).toDateString()}${appointment.time ? ` at ${appointment.time}` : ""}. Confirm and prepare. ${type === "VIRTUAL" ? "Send the video call link on WhatsApp." : ""}`,
        type: "INFO",
        link: "/admin/appointments",
      },
    });

    return Response.json({
      ok: true,
      appointment,
      message: type === "VIRTUAL"
        ? `Virtual consultation requested. We will confirm the video call time on WhatsApp (${COMPANY.whatsapp}).`
        : `Booked! We will confirm your ${type.toLowerCase()} on ${new Date(date).toDateString()} shortly. Questions? WhatsApp ${COMPANY.whatsapp}.`,
    });
  } catch (err) {
    return apiError(err);
  }
}
