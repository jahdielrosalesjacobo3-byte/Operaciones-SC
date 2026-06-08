function n(v: number) {
  return v.toLocaleString('es-MX');
}

interface CarriersStatusStripProps {
  hasFilters: boolean;
  unitsWithSpecialValues: number;
}

export function CarriersStatusStrip({
  hasFilters,
  unitsWithSpecialValues,
}: CarriersStatusStripProps) {
  if (!hasFilters && unitsWithSpecialValues === 0) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {hasFilters && (
        <>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-brand-primary/10 px-3 py-1 text-[11px] font-semibold text-brand-primary">
            <svg
              className="h-3 w-3"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <polygon points="22 3 2 3 10 12.46 10 19 14 21 14 12.46 22 3" />
            </svg>
            KPIs filtrados
          </span>
          <span className="text-[11px] text-gray-400">
            Los valores reflejan únicamente los registros del filtro activo
          </span>
        </>
      )}
      {unitsWithSpecialValues > 0 && (
        <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700">
          <svg
            className="h-3 w-3"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>
          {n(unitsWithSpecialValues)} credencial
          {unitsWithSpecialValues !== 1 ? 'es' : ''} pendiente
          {unitsWithSpecialValues !== 1 ? 's' : ''} de activar
        </span>
      )}
    </div>
  );
}
