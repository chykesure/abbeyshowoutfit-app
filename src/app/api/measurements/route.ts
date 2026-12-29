import { db } from "@/lib/db";
import { requireUser, apiError, AuthError } from "@/lib/auth";

// Customer measurement profiles CRUD
export async function POST(req: Request) {
  try {
    const user = await requireUser();
    const body = await req.json();
    let customerId = user.customerId;

    // staff (with measurement module access) can create for a customer
    if (!customerId && body.customerId) {
      if (!["MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER", "PRODUCTION_MANAGER"].includes(user.role)) {
        throw new AuthError("Not allowed", 403);
      }
      customerId = body.customerId;
    }
    if (!customerId) throw new AuthError("No customer profile linked to this account", 400);

    const num = (v: unknown) => (v === undefined || v === null || v === "" ? null : parseFloat(String(v)));
    const measurement = await db.measurement.create({
      data: {
        customerId,
        label: body.label || "Measurement profile",
        template: body.template || "FULL_NATIVE",
        neck: num(body.neck), shoulder: num(body.shoulder), chest: num(body.chest), bust: num(body.bust),
        sleeveLength: num(body.sleeveLength), shirtLength: num(body.shirtLength),
        waist: num(body.waist), hips: num(body.hips), thigh: num(body.thigh),
        inseam: num(body.inseam), trouserLength: num(body.trouserLength), gownLength: num(body.gownLength),
        takenBy: body.takenBy ?? user.name,
        takenById: user.id,
        notes: body.notes || null,
      },
    });
    return Response.json({ ok: true, measurement: JSON.parse(JSON.stringify(measurement)) });
  } catch (err) {
    return apiError(err);
  }
}

export async function DELETE(req: Request) {
  try {
    const user = await requireUser();
    const id = new URL(req.url).searchParams.get("id");
    if (!id) throw new AuthError("Missing id", 400);
    const m = await db.measurement.findUnique({ where: { id } });
    if (!m) throw new AuthError("Not found", 404);
    if (user.customerId && m.customerId !== user.customerId) throw new AuthError("Not your measurement", 403);
    if (!user.customerId && !["MANAGING_DIRECTOR", "GENERAL_MANAGER", "BRANCH_MANAGER", "SALES_OFFICER", "PRODUCTION_MANAGER"].includes(user.role)) {
      throw new AuthError("Not allowed", 403);
    }
    await db.measurement.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
