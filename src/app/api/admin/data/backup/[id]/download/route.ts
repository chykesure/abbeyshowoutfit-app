import { requireModule, apiError } from "@/lib/auth";
import { actorFrom, readBackupForDownload, rateLimit, DataSecurityError } from "@/lib/dataProtection";

export const dynamic = "force-dynamic";

// GET /api/admin/data/backup/[id]/download — verified, decrypted-in-transit download.
// Integrity (SHA-256) is checked BEFORE a single byte leaves the server.
export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const user = await requireModule("data");
    const actor = actorFrom(user, req);
    if (!rateLimit(`download:${user.id}`, 20, 60 * 60 * 1000)) {
      return Response.json({ error: "Download rate limit reached — maximum 20 per hour." }, { status: 429 });
    }
    const { id } = await params;
    const { filename, json } = await readBackupForDownload(id, actor);
    return new Response(new Uint8Array(json), {
      headers: {
        "Content-Type": "application/json",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store, no-cache, must-revalidate, private",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (err) {
    if (err instanceof DataSecurityError) return Response.json({ error: err.message }, { status: err.status });
    return apiError(err);
  }
}
