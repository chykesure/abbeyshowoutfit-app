import { db } from "@/lib/db";
import { getSessionUser, canAccess } from "@/lib/auth";
import { formatDate } from "@/lib/utils";
import { EmptyState } from "@/components/ui";
import BlogManager from "./BlogManager";

export const dynamic = "force-dynamic";
export const metadata = { title: "Journal Management" };

export default async function AdminBlog() {
  const user = await getSessionUser();
  if (!user || !canAccess(user, "blog")) return <EmptyState title="Access restricted" />;

  const posts = await db.blogPost.findMany({ orderBy: { publishedAt: "desc" } });

  return (
    <div>
      <div>
        <p className="kicker">Publications</p>
        <h1 className="mt-1 font-serif text-3xl font-black text-ivory">The <span className="gold-text">Journal</span></h1>
        <p className="mt-2 text-sm text-white/55">
          Fully admin-defined: write, edit, publish or retire every article. {posts.filter((p) => p.published).length} published · {posts.reduce((s, p) => s + p.views, 0)} total reads
        </p>
      </div>

      <BlogManager
        author={user.name}
        posts={posts.map((p) => ({
          id: p.id, title: p.title, slug: p.slug, excerpt: p.excerpt, content: p.content,
          category: p.category, tags: p.tags, author: p.author, published: p.published,
          publishedAt: formatDate(p.publishedAt), views: p.views, coverImage: p.coverImage,
        }))}
      />
    </div>
  );
}
