import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

const CATEGORIES = ["STYLE_GUIDE", "BEHIND_SCENES", "FABRIC_SPOTLIGHT", "LOOKBOOK", "NEWS"];

// Update a journal post (edit fields or flip publish state)
export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("blog");
    const { id } = await params;
    const body = await req.json();

    const data: Record<string, unknown> = {};
    if (body.title?.trim()) data.title = body.title.trim();
    if (body.excerpt?.trim()) data.excerpt = body.excerpt.trim();
    if (body.content?.trim()) data.content = body.content.trim();
    if (body.category && CATEGORIES.includes(body.category)) data.category = body.category;
    if (body.tags !== undefined) data.tags = body.tags?.trim() || null;
    if (body.coverImage !== undefined) data.coverImage = body.coverImage || null;
    if (body.author?.trim()) data.author = body.author.trim();
    if (typeof body.published === "boolean") {
      data.published = body.published;
      if (body.published) {
        const existing = await db.blogPost.findUnique({ where: { id } });
        if (!existing?.publishedAt) data.publishedAt = new Date();
      }
    }

    const existing = await db.blogPost.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Post not found", 404);

    await db.blogPost.update({ where: { id }, data });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}

// Delete a journal post
export async function DELETE(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    await requireModule("blog");
    const { id } = await params;
    const existing = await db.blogPost.findUnique({ where: { id } });
    if (!existing) throw new AuthError("Post not found", 404);
    await db.blogPost.delete({ where: { id } });
    return Response.json({ ok: true });
  } catch (err) {
    return apiError(err);
  }
}
