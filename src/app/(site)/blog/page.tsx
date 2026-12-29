import { db } from "@/lib/db";
import { formatDate } from "@/lib/utils";
import { Calendar, Eye, ArrowRight } from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";
export const metadata = { title: "The Journal, Style Guides & Behind The Seams" };

export default async function BlogPage() {
  const posts = await db.blogPost.findMany({ where: { published: true }, orderBy: { publishedAt: "desc" } });

  return (
    <div className="bg-ink-900">
      <div className="border-b border-white/10 bg-ink-950 py-14 pattern-bg">
        <div className="container-lux text-center">
          <p className="kicker">The Abbeyshow Journal</p>
          <h1 className="mt-2 font-serif text-4xl font-black text-ivory">Style <span className="gold-text">Intelligence</span></h1>
          <p className="mx-auto mt-3 max-w-lg text-sm text-white/55">Guides from our atelier floor, fabric intelligence, behind-the-scenes craft and collection lookbooks.</p>
        </div>
      </div>

      <div className="container-lux py-12">
        <div className="grid gap-6 md:grid-cols-2 lg:grid-cols-3">
          {posts.map((p, idx) => (
            <Link key={p.id} href={`/blog/${p.slug}`} className={`card-hover group flex flex-col overflow-hidden ${idx === 0 ? "lg:col-span-2" : ""}`}>
              {p.coverImage ? (
                <div className="relative h-56 w-full overflow-hidden">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.coverImage} alt={p.title} className={`h-full w-full object-cover transition duration-700 group-hover:scale-105 ${idx === 0 ? "object-[center_22%]" : "object-top"}`} />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-850 to-transparent" />
                </div>
              ) : idx === 0 && (
                <div className="relative h-56">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src="/img/shirt-orange-palm.jpg" alt="" className="h-full w-full object-cover object-top opacity-80" />
                  <div className="absolute inset-0 bg-gradient-to-t from-ink-850 to-transparent" />
                </div>
              )}
              <div className="flex flex-1 flex-col p-6">
                <div className="flex items-center gap-3 text-[10px] font-bold uppercase tracking-wider text-gold-500">
                  <span>{p.category.replace("_", " ")}</span>
                  <span className="text-white/25">·</span>
                </div>
                <h2 className={`mt-2 flex-1 font-serif font-bold leading-snug text-ivory group-hover:text-gold-300 ${idx === 0 ? "text-2xl" : "text-lg"}`}>{p.title}</h2>
                <p className="mt-3 line-clamp-2 text-sm text-white/55">{p.excerpt}</p>
                <div className="mt-4 flex items-center justify-between text-xs text-white/40">
                  <span className="flex items-center gap-1.5"><Calendar size={12} /> {formatDate(p.publishedAt)} · {p.author}</span>
                  <span className="flex items-center gap-1"><Eye size={12} /> {p.views}</span>
                </div>
                <p className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-gold-400">Read Article <ArrowRight size={12} className="transition group-hover:translate-x-1" /></p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}
