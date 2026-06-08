export default function RutasLoading() {
  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="max-w-screen-2xl mx-auto p-6 lg:p-8 animate-pulse">

        {/* Header skeleton */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div className="space-y-2">
            <div className="h-7 w-56 bg-gray-200 rounded" />
            <div className="h-4 w-80 bg-gray-100 rounded" />
          </div>
          <div className="h-9 w-28 bg-gray-200 rounded-lg" />
        </div>

        {/* Filters skeleton */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 mb-6">
          <div className="flex flex-wrap gap-3">
            <div className="h-9 w-24 bg-gray-100 rounded-lg" />
            <div className="h-9 w-56 bg-gray-100 rounded-lg" />
            <div className="h-9 w-44 bg-gray-100 rounded-lg" />
            <div className="h-9 w-20 bg-gray-200 rounded-lg" />
          </div>
        </div>

        {/* KPI cards skeleton */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 border-t-gray-200">
              <div className="h-3 w-20 bg-gray-100 rounded mb-3" />
              <div className="h-9 w-24 bg-gray-200 rounded" />
              <div className="h-3 w-16 bg-gray-100 rounded mt-2" />
            </div>
          ))}
        </div>

        {/* Table skeleton */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100">
            <div className="h-4 w-32 bg-gray-200 rounded" />
          </div>
          <div className="divide-y divide-gray-100">
            {[...Array(8)].map((_, i) => (
              <div key={i} className="flex gap-4 px-4 py-3">
                <div className="h-4 w-24 bg-gray-100 rounded" />
                <div className="h-4 w-8 bg-gray-100 rounded" />
                <div className="h-4 flex-1 bg-gray-100 rounded" />
                <div className="h-4 w-16 bg-gray-100 rounded" />
                <div className="h-4 w-16 bg-gray-100 rounded" />
              </div>
            ))}
          </div>
        </div>

      </div>
    </div>
  );
}
