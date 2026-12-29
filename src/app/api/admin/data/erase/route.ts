import { requireModule, apiError } from "@/lib/auth";
import {
  actorFrom, guardDataAction, eraseScopes, rateLimit, DataSecurityError, ERASE_SCOPES,
} from "@/lib/dataProtection";

export const dynamic = "force-dynamic";

// POST /api/admin/data/erase — scoped erase (whitelisted) or FULL_RESET (MD only).
// Requires password re-verification + typed confirmation phrase.
export async function POST(req: Request) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);
    if (!rateLimit(`erase:${user.id}`, 3, 10 * 60 * 1000)) {
      return Response.json({ error: "Erase rate limit reached — maximum 3 attempts per 10 minutes." }, { status: 429 });
    }
    const { password, phrase, scopes } = await req.json();
    const list: string[] = Array.isArray(scopes) ? scopes : [];
    const fullReset = list.includes("FULL_RESET");
    const validKeys = ERASE_SCOPES.map((s) => s.key);
    const unknown = list.filter((k) => k !== "FULL_RESET" && !validKeys.includes(k));
    if (unknown.length > 0) {
      return Response.json({ error: `Unknown scope(s): ${unknown.join(", ")}. Only whitelisted scopes can be erased.` }, { status: 400 });
    }
    if (list.length === 0) {
      return Response.json({ error: "Select at least one data scope to erase." }, { status: 400 });
    }
    await guardDataAction(user, password ?? "", fullReset ? "FULL_RESET" : "DATA_ERASE", list.join(","), actor);
    const result = await eraseScopes(list, actor, {
      phrase: phrase ?? "",
      fullReset,
    });
    return Response.json({ ok: true, perScope: result.perScope, message: "Erase complete. The action is recorded in the audit trail." });
  } catch (err) {
    if (err instanceof DataSecurityError) return Response.json({ error: err.message }, { status: err.status });
    return apiError(err);
  }
}
