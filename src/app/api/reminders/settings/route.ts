import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { ensureReminderSettings } from "@/lib/reminders";

export async function GET() {
  try {
    await requireModule("production");
    const settings = await ensureReminderSettings();
    return Response.json({ settings });
  } catch (err) {
    return apiError(err);
  }
}

export async function PUT(req: Request) {
  try {
    await requireModule("production");
    const body = await req.json();
    const settings = await ensureReminderSettings();

    const first = Number(body.firstReminderDays);
    const final = Number(body.finalReminderDays);
    if (!Number.isInteger(first) || first < 0 || first > 60) throw new AuthError("First reminder must be 0 to 60 days", 400);
    if (!Number.isInteger(final) || final < 0 || final > first) throw new AuthError("Final reminder cannot come after the first reminder", 400);
    const roles = Array.isArray(body.notifyRoles)
      ? body.notifyRoles.join(",")
      : String(body.notifyRoles ?? "").split(",").map((r: string) => r.trim()).filter(Boolean).join(",");
    if (!roles) throw new AuthError("Choose at least one role to notify", 400);
    const template = String(body.messageTemplate ?? "").trim();
    if (!template) throw new AuthError("Message template cannot be empty", 400);

    const updated = await db.reminderSettings.update({
      where: { id: settings.id },
      data: {
        firstReminderDays: first,
        finalReminderDays: final,
        notifyRoles: roles,
        autoNotify: !!body.autoNotify,
        messageTemplate: template,
      },
    });
    return Response.json({ ok: true, settings: updated });
  } catch (err) {
    return apiError(err);
  }
}
