export default function DashboardLoading() {
  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg animate-pulse motion-reduce:animate-none">
      {/* Header */}
      <div className="flex h-[68px] flex-shrink-0 items-center justify-between border-b border-slate-200 bg-white px-6">
        <div className="h-5 w-36 rounded bg-slate-200" />
        <div className="h-8 w-32 rounded-lg bg-slate-200" />
      </div>

      <div className="min-h-0 flex-1 overflow-auto">
        {/* Zona de mando */}
        <div className="command-block">
          <div className="mx-auto grid max-w-screen-2xl gap-x-12 gap-y-8 px-6 py-7 lg:grid-cols-5 lg:px-8">
            <div className="lg:col-span-3">
              <div className="h-2.5 w-44 rounded bg-white/10" />
              <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:gap-12">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i}>
                    <div className="h-2.5 w-28 rounded bg-white/10" />
                    <div className="mt-2.5 h-9 w-24 rounded bg-white/15" />
                  </div>
                ))}
              </div>
              <div className="mt-7 h-3 w-96 max-w-full rounded bg-white/10" />
            </div>
            <div className="lg:col-span-2 lg:border-l lg:border-white/[0.08] lg:pl-10">
              <div className="h-2.5 w-32 rounded bg-white/10" />
              <div className="mt-4 space-y-4">
                {Array.from({ length: 3 }).map((_, i) => (
                  <div key={i} className="flex items-start gap-3">
                    <div className="mt-1 h-2 w-2 rounded-full bg-white/15" />
                    <div className="flex-1">
                      <div className="mb-1.5 h-2.5 w-28 rounded bg-white/10" />
                      <div className="h-3 w-40 rounded bg-white/15" />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        <div className="mx-auto max-w-screen-2xl p-6 lg:p-8">
          {/* Cinta de indicadores */}
          <div className="mb-10 border-y border-slate-300/60">
            <div className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-6">
              {Array.from({ length: 6 }).map((_, i) => (
                <div key={i} className="px-4 py-3.5">
                  <div className="h-2.5 w-24 rounded bg-slate-200" />
                  <div className="mt-2.5 h-5 w-14 rounded bg-slate-200" />
                  <div className="mt-1.5 h-2.5 w-16 rounded bg-slate-100" />
                </div>
              ))}
            </div>
          </div>

          {/* Sección abierta: heading con tick + tablas en ledger */}
          <div className="mb-5">
            <div className="h-4 w-56 rounded bg-slate-200" />
            <div className="mt-2 h-[3px] w-10 rounded-full bg-slate-300" />
          </div>
          <div className="grid grid-cols-1 gap-x-14 gap-y-7 lg:grid-cols-2">
            {Array.from({ length: 2 }).map((_, t) => (
              <div key={t}>
                <div className="mb-2.5 h-2.5 w-44 rounded bg-slate-200" />
                <div className="border-y border-slate-300/60 py-2">
                  <div className="h-2.5 w-full max-w-[280px] rounded bg-slate-200" />
                </div>
                {Array.from({ length: 5 }).map((_, i) => (
                  <div key={i} className="flex gap-4 border-b border-slate-200/70 py-2.5">
                    <div className="h-3 w-28 rounded bg-slate-200" />
                    <div className="ml-auto h-3 w-12 rounded bg-slate-100" />
                  </div>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
