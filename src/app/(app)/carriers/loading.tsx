export default function CarriersLoading() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg animate-pulse">
      {/* Header */}
      <div className="flex h-[68px] flex-shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-6">
        <div className="flex-1">
          <div className="h-5 w-24 rounded bg-slate-200" />
          <div className="mt-1 h-3 w-48 rounded bg-slate-100" />
        </div>
        <div className="h-8 w-28 rounded-lg bg-slate-200" />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-screen-2xl p-6">
          {/* KPI cards — 8 columns */}
          <div className="mb-6 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
            {Array.from({ length: 8 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-2 h-3 w-16 rounded bg-slate-200" />
                <div className="h-7 w-12 rounded bg-slate-200" />
              </div>
            ))}
          </div>

          {/* Filter bar */}
          <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="h-9 w-32 rounded-lg bg-slate-200" />
              ))}
            </div>
          </div>

          {/* Table */}
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
              <div className="h-3 w-48 rounded bg-slate-200" />
            </div>
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex gap-4 border-b border-gray-100 px-4 py-3 last:border-0">
                <div className="h-3 w-32 rounded bg-slate-100" />
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-3 w-24 rounded bg-slate-100" />
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-3 w-16 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
