import { getSessionUser, canAccess, apiError, AuthError } from "@/lib/auth";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 8 * 1024 * 1024;

/** Shared image upload for admin media (journal covers, academy photos). Returns a public URL. */
export async function POST(req: Request) {
  try {
    const user = await getSessionUser();
    if (!user || (!canAccess(user, "blog") && !canAccess(user, "academy") && !canAccess(user, "inventory"))) {
      throw new AuthError("Not allowed", 403);
    }
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new AuthError("No file uploaded", 400);
    if (!ALLOWED.includes(file.type)) throw new AuthError("Only JPG, PNG or WebP images are allowed", 400);
    if (file.size > MAX_BYTES) throw new AuthError("Image must be under 8MB", 400);

    const ext = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const name = `cover-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });
    await writeFile(path.join(dir, name), Buffer.from(await file.arrayBuffer()));

    return Response.json({ ok: true, url: `/uploads/${name}` });
  } catch (err) {
    return apiError(err);
  }
}
