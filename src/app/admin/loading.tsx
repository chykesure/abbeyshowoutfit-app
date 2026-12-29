// Skeleton for the admin dashboard while the numbers load
export default function AdminLoading() {
  return (
    <div>
      <div className="h-9 w-72 animate-pulse rounded-lg bg-white/10" />
      <div className="mt-8 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-white/[0.06]" style={{ animationDelay: `${i * 120}ms` }} />
        ))}
      </div>
      <div className="mt-6 grid gap-4 xl:grid-cols-3">
        <div className="h-72 animate-pulse rounded-xl bg-white/[0.05] xl:col-span-2" />
        <div className="h-72 animate-pulse rounded-xl bg-white/[0.05]" />
      </div>
    </div>
  );
}
