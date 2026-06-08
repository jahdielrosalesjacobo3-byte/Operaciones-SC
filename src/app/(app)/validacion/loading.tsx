export default function ValidacionLoading() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg animate-pulse">
      <div className="flex h-[68px] flex-shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-6">
        <div className="flex-1">
          <div className="h-5 w-24 rounded bg-slate-200" />
          <div className="mt-1 h-3 w-48 rounded bg-slate-100" />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-screen-2xl p-6 space-y-4">
          <div className="grid grid-cols-2 gap-3 md:grid-cols-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="mb-2 h-3 w-16 rounded bg-slate-200" />
                <div className="h-7 w-12 rounded bg-slate-200" />
              </div>
            ))}
          </div>

          <div className="rounded-xl border border-gray-200 bg-white p-4">
            <div className="flex flex-wrap gap-3">
              {Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="h-9 w-32 rounded-lg bg-slate-200" />
              ))}
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            <div className="border-b border-gray-200 bg-gray-50 px-4 py-3">
              <div className="h-3 w-64 rounded bg-slate-200" />
            </div>
            {Array.from({ length: 10 }).map((_, i) => (
              <div key={i} className="flex gap-6 border-b border-gray-100 px-4 py-3 last:border-0">
                <div className="h-3 w-28 rounded bg-slate-100" />
                <div className="h-3 w-16 rounded bg-slate-100" />
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-3 w-20 rounded bg-slate-100" />
                <div className="h-3 w-24 rounded bg-slate-100" />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
