export default function MapaLoading() {
  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="max-w-screen-2xl mx-auto p-6 lg:p-8 animate-pulse">

        {/* Header skeleton */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="space-y-2">
            <div className="h-7 w-48 bg-gray-200 rounded" />
            <div className="h-4 w-72 bg-gray-100 rounded" />
          </div>
          <div className="h-9 w-28 bg-gray-200 rounded-lg" />
        </div>

        {/* Filter bar skeleton */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-3">
            <div className="h-9 w-20 bg-gray-100 rounded-lg" />
            <div className="h-9 w-52 bg-gray-100 rounded-lg" />
            <div className="h-9 w-44 bg-gray-100 rounded-lg" />
            <div className="h-9 w-20 bg-gray-200 rounded-lg" />
          </div>
        </div>

        {/* KPI cards skeleton */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 border-t-indigo-200">
            <div className="h-3 w-32 bg-gray-100 rounded mb-3" />
            <div className="h-9 w-16 bg-gray-200 rounded" />
          </div>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 border-t-emerald-200">
            <div className="h-3 w-32 bg-gray-100 rounded mb-3" />
            <div className="h-9 w-16 bg-gray-200 rounded" />
          </div>
        </div>

        {/* Map placeholder */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-gray-100">
            <div className="h-4 w-40 bg-gray-100 rounded" />
          </div>
          <div className="h-[480px] bg-gray-100" />
        </div>

        {/* Table placeholder */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="h-4 w-24 bg-gray-100 rounded" />
          </div>
          <div className="divide-y divide-gray-100">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="flex gap-4 px-4 py-3">
                <div className="h-4 w-40 bg-gray-100 rounded" />
                <div className="h-4 w-24 bg-gray-100 rounded" />
                <div className="h-4 w-12 bg-gray-100 rounded ml-auto" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
