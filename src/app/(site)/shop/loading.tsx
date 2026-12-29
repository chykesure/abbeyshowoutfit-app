// Skeleton loading state, matches the shop grid rhythm
export default function ShopLoading() {
  return (
    <div className="bg-ink-900">
      <div className="container-lux py-10">
        <div className="h-9 w-64 animate-pulse rounded-lg bg-white/10" />
        <div className="mt-4 flex gap-2">
          {[64, 88, 76, 96, 70].map((w, i) => (
            <div key={i} className="h-8 animate-pulse rounded-full bg-white/5" style={{ width: w }} />
          ))}
        </div>
        <div className="mt-10 grid grid-cols-2 gap-5 md:grid-cols-3 lg:grid-cols-4">
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} className="overflow-hidden rounded-2xl border border-white/5">
              <div className="h-72 w-full animate-pulse bg-white/[0.06]" style={{ animationDelay: `${i * 90}ms` }} />
              <div className="space-y-2 p-4">
                <div className="h-3 w-3/4 animate-pulse rounded bg-white/10" />
                <div className="h-3 w-1/3 animate-pulse rounded bg-white/5" />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
