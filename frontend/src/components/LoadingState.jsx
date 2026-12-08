export function ProductGridSkeleton({ count = 10 }) {
  return (
    <div className="grid grid-cols-2 gap-3.5 sm:gap-6 lg:grid-cols-3">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="animate-pulse overflow-hidden rounded-2xl border border-slate-200 bg-white"
        >
          <div className="aspect-[2/3] w-full bg-slate-200" />
          <div className="space-y-2.5 p-3">
            <div className="h-3 w-1/2 rounded bg-slate-200" />
            <div className="h-4 w-5/6 rounded bg-slate-200" />
            <div className="flex gap-2 pt-2">
              <div className="h-8 flex-1 rounded bg-slate-200" />
              <div className="h-8 flex-1 rounded bg-slate-200" />
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function PageSpinner({ label = "Loading..." }) {
  return (
    <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-slate-500">
      <div className="h-8 w-8 animate-spin rounded-full border-4 border-slate-200 border-t-[#D97706]" />
      <p className="text-sm">{label}</p>
    </div>
  );
}
