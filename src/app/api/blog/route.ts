import { db } from "@/lib/db";
import { requireModule, apiError, AuthError } from "@/lib/auth";

const CATEGORIES = ["STYLE_GUIDE", "BEHIND_SCENES", "FABRIC_SPOTLIGHT", "LOOKBOOK", "NEWS"];

function slugify(title: string): string {
  return title
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, "")
    .trim()
    .replace(/\s+/g, "-")
    .slice(0, 70);
}

// Journal is fully admin-defined: create a post (MD/GM or staff with blog permission)
export async function POST(req: Request) {
  try {
    await requireModule("blog");
    const body = await req.json();
    const { title, category, excerpt, content, tags, coverImage, published, author } = body;
    if (!title?.trim() || !excerpt?.trim() || !content?.trim()) {
      throw new AuthError("Title, excerpt and content are required", 400);
    }
    const cat = CATEGORIES.includes(category) ? category : "NEWS";

    // unique slug
    let slug = slugify(title) || `post-${Date.now()}`;
    const clash = await db.blogPost.findUnique({ where: { slug } });
    if (clash) slug = `${slug}-${Math.random().toString(36).slice(2, 6)}`;

    const post = await db.blogPost.create({
      data: {
        title: title.trim(),
        slug,
        excerpt: excerpt.trim(),
        content: content.trim(),
        category: cat,
        tags: tags?.trim() || null,
        coverImage: coverImage || null,
        author: author?.trim() || "Abbeyshow Editorial",
        published: Boolean(published),
        publishedAt: published ? new Date() : null,
      },
    });
    return Response.json({ ok: true, post });
  } catch (err) {
    return apiError(err);
  }
}
