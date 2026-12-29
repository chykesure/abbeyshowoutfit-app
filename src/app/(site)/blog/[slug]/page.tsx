import { db } from "@/lib/db";
import { notFound } from "next/navigation";
import { formatDate } from "@/lib/utils";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await db.blogPost.findUnique({ where: { slug } });
  return { title: post ? post.title : "Article" };
}

export default async function BlogPostPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = await db.blogPost.findUnique({ where: { slug } });
  if (!post || !post.published) notFound();

  const related = await db.blogPost.findMany({ where: { published: true, id: { not: post.id } }, take: 3, orderBy: { publishedAt: "desc" } });

  return (
    <div className="bg-ink-900">
      <article className="container-lux max-w-3xl py-12">
        <Link href="/blog" className="inline-flex items-center gap-1.5 text-xs text-white/50 hover:text-gold-400"><ArrowLeft size={13} /> Back to Journal</Link>
        <p className="kicker mt-6">{post.category.replace("_", " ")}</p>
        <h1 className="mt-2 font-serif text-3xl font-black leading-tight text-ivory sm:text-4xl">{post.title}</h1>
        <p className="mt-4 flex items-center gap-3 text-xs text-white/45">
          <span>{formatDate(post.publishedAt)}</span><span>·</span><span>{post.author}</span><span>·</span><span>{post.views} views</span>
        </p>
        <div className="gold-divider my-8" />
        {post.coverImage && (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={post.coverImage} alt={post.title} className="max-h-[420px] w-full rounded-2xl border border-white/10 object-cover object-top" />
        )}
        <p className="font-serif text-lg italic leading-relaxed text-white/70">{post.excerpt}</p>
        <div className="mt-8 space-y-5 leading-relaxed text-white/70">
          {post.content.split("\n\n").map((para, i) => <p key={i}>{para}</p>)}
        </div>
        <div className="mt-10 rounded-xl border border-gold-500/30 bg-gold-500/5 p-6 text-center">
          <p className="font-serif text-lg italic text-gold-300">&ldquo;God Is The Great Designer&rdquo;</p>
          <p className="mt-2 text-sm text-white/55">Ready to commission your own masterpiece?</p>
          <div className="mt-4 flex flex-wrap justify-center gap-3">
            <Link href="/custom-order" className="btn-gold btn-sm px-5 py-2.5">Order Custom</Link>
            <Link href="/shop" className="btn-ghost btn-sm px-5 py-2.5">Shop Collection</Link>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <div className="border-t border-white/10 bg-ink-950/60 py-12">
          <div className="container-lux max-w-5xl">
            <h2 className="font-serif text-xl font-bold text-ivory">More From The Journal</h2>
            <div className="mt-6 grid gap-5 md:grid-cols-3">
              {related.map((r) => (
                <Link key={r.id} href={`/blog/${r.slug}`} className="card-hover group p-5">
                  <p className="text-[10px] font-bold uppercase tracking-wider text-gold-500">{r.category.replace("_", " ")}</p>
                  <h3 className="mt-2 line-clamp-3 font-serif text-base font-bold leading-snug text-ivory group-hover:text-gold-300">{r.title}</h3>
                </Link>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
