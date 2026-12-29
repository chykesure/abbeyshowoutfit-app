import { db } from "@/lib/db";
import { requireModule, apiError } from "@/lib/auth";
import { lockedAccounts } from "@/lib/security";

export const dynamic = "force-dynamic";

// GET /api/admin/security — live feed for the Security Watch monitor (MD + GM only)
export async function GET() {
  try {
    await requireModule("security");
    const events = await db.securityEvent.findMany({ orderBy: { createdAt: "desc" }, take: 100 });
    const since24h = new Date(Date.now() - 24 * 3600 * 1000);
    const [failed24h, lockouts24h, throttled24h, staff2fa] = await Promise.all([
      db.securityEvent.count({ where: { kind: "LOGIN_FAILED", createdAt: { gte: since24h } } }),
      db.securityEvent.count({ where: { kind: "LOGIN_LOCKOUT", createdAt: { gte: since24h } } }),
      db.securityEvent.count({ where: { kind: "RATE_LIMITED", createdAt: { gte: since24h } } }),
      db.user.findMany({
        where: { active: true, role: { not: "CUSTOMER" } },
        select: { name: true, email: true, role: true, twoFactorEnabled: true },
        orderBy: { name: "asc" },
      }),
    ]);
    return Response.json({ ok: true, events, stats: { failed24h, lockouts24h, throttled24h }, staff2fa, locked: lockedAccounts() });
  } catch (err) {
    return apiError(err);
  }
}

// DELETE /api/admin/security?olderThanDays=30 — housekeeping: purge old events (MD + GM only)
export async function DELETE(req: Request) {
  try {
    await requireModule("security");
    const days = Number(new URL(req.url).searchParams.get("olderThanDays") ?? 30);
    const cutoff = new Date(Date.now() - Math.max(7, days) * 24 * 3600 * 1000);
    const gone = await db.securityEvent.deleteMany({ where: { createdAt: { lt: cutoff }, severity: { not: "CRITICAL" } } });
    return Response.json({ ok: true, deleted: gone.count });
  } catch (err) {
    return apiError(err);
  }
}
