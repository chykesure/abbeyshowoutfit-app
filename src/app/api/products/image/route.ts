import ZAI from "z-ai-web-dev-sdk";
import { requireModule, apiError, AuthError } from "@/lib/auth";
import { mkdir, writeFile } from "fs/promises";
import path from "path";

export const dynamic = "force-dynamic";
export const maxDuration = 120;

const ALLOWED = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 10 * 1024 * 1024;

/**
 * Product photo pipeline: a staff member snaps a fresh garment and uploads it.
 * The original is stored, then AI retouches the garment onto a mannequin for a
 * premium studio look. Falls back to the original photo if AI processing fails.
 */
export async function POST(req: Request) {
  try {
    await requireModule("inventory");
    const form = await req.formData();
    const file = form.get("file");
    if (!(file instanceof File)) throw new AuthError("No file uploaded", 400);
    if (!ALLOWED.includes(file.type)) throw new AuthError("Only JPG, PNG or WebP images are allowed", 400);
    if (file.size > MAX_BYTES) throw new AuthError("Image must be under 10MB", 400);

    const dir = path.join(process.cwd(), "public", "uploads");
    await mkdir(dir, { recursive: true });

    // 1. save the raw snapshot
    const rawExt = file.type === "image/png" ? "png" : file.type === "image/webp" ? "webp" : "jpg";
    const rawName = `raw-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${rawExt}`;
    const bytes = Buffer.from(await file.arrayBuffer());
    await writeFile(path.join(dir, rawName), bytes);
    const originalUrl = `/uploads/${rawName}`;

    // 2. AI retouch onto a mannequin
    const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
    try {
      const zai = await ZAI.create();
      const response = await zai.images.generations.edit({
        prompt:
          "Professional luxury fashion e-commerce product photograph: display this exact garment on a headless tailor's mannequin, front view, full garment visible, deep black studio background with a soft warm golden rim light, studio lighting, fabric colour, pattern and details preserved exactly, crisp premium catalogue look, high resolution",
        image: dataUrl,
        size: "864x1152",
      });

      const b64 = response.data?.[0]?.base64;
      if (!b64) throw new Error("No image returned");
      const retouchedName = `mq-${Date.now()}-${Math.random().toString(36).slice(2, 8)}.png`;
      await writeFile(path.join(dir, retouchedName), Buffer.from(b64, "base64"));
      return Response.json({ ok: true, original: originalUrl, retouched: `/uploads/${retouchedName}` });
    } catch (aiErr) {
      console.error("AI retouch failed, using raw photo:", aiErr);
      return Response.json({ ok: true, original: originalUrl, retouched: null, warning: "AI retouch unavailable, the original photo was kept" });
    }
  } catch (err) {
    return apiError(err);
  }
}
