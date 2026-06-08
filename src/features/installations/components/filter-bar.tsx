import type { InstallationSubtypeCounts } from '@/server/installations/queries';

const SUBTIPO_LABELS: Record<string, string> = {
  instalacion:   'Instalación',
  reinstalacion: 'Reinstalación',
  sat:           'SAT',
  quinta:        '5ta cámara',
  retiro:        'Retiro',
  otro:          'Otro',
};

const SUBTIPO_KEYS = ['instalacion', 'reinstalacion', 'sat', 'quinta', 'retiro', 'otro'] as const;
type SubtipoKey = typeof SUBTIPO_KEYS[number];

interface FilterParams {
  year: number;
  q?: string;
  subtipo?: string;
  cedis?: string;
  placa?: string;
  desde?: string;
  hasta?: string;
  pageSize?: number;
}

// Builds a filter-change href — intentionally omits `page` so any filter change resets to page 1.
function buildHref({ year, q, subtipo, cedis, placa, desde, hasta, pageSize }: FilterParams): string {
  const p = new URLSearchParams();
  p.set('year', String(year));
  if (q) p.set('q', q);
  if (subtipo) p.set('subtipo', subtipo);
  if (cedis) p.set('cedis', cedis);
  if (placa) p.set('placa', placa);
  if (desde) p.set('desde', desde);
  if (hasta) p.set('hasta', hasta);
  if (pageSize && pageSize !== 20) p.set('pageSize', String(pageSize));
  return `/instalaciones?${p.toString()}`;
}

interface Props extends FilterParams {
  subtypeCounts: InstallationSubtypeCounts;
}

function n(v: number) { return v.toLocaleString('es-MX'); }

const dateInputClassName =
  'border border-gray-300 rounded-lg px-2 py-1.5 text-sm w-36 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white text-gray-700';

export function InstallationsFilterBar({ year, q, subtipo, cedis, placa, desde, hasta, pageSize = 20, subtypeCounts }: Props) {
  const hasActiveFilters = !!(q || subtipo || cedis || placa || desde || hasta);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 mb-4 shadow-sm space-y-3">
      {/* Form: q + cedis + placa + rango de fechas. Subtipo se maneja por chips/links. page no se incluye — submit resetea a page 1. */}
      <form method="GET" action="/instalaciones" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="year" value={year} />
        {subtipo && <input type="hidden" name="subtipo" value={subtipo} />}
        {pageSize !== 20 && <input type="hidden" name="pageSize" value={pageSize} />}

        <label htmlFor="inst-q" className="sr-only">Búsqueda (placa, actividad o CEDIS)</label>
        <input
          id="inst-q"
          type="text"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Buscar por placa, actividad o CEDIS..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-72 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />
        <label htmlFor="inst-cedis" className="sr-only">CEDIS</label>
        <input
          id="inst-cedis"
          type="text"
          name="cedis"
          defaultValue={cedis ?? ''}
          placeholder="CEDIS..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-40 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />
        <label htmlFor="inst-placa" className="sr-only">Placa</label>
        <input
          id="inst-placa"
          type="text"
          name="placa"
          defaultValue={placa ?? ''}
          placeholder="Placa..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-32 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />

        <div className="flex items-center gap-1.5">
          <label htmlFor="inst-desde" className="text-xs font-medium text-gray-400">Del</label>
          <input
            id="inst-desde"
            type="date"
            name="desde"
            defaultValue={desde ?? ''}
            className={dateInputClassName}
          />
          <label htmlFor="inst-hasta" className="text-xs font-medium text-gray-400">al</label>
          <input
            id="inst-hasta"
            type="date"
            name="hasta"
            defaultValue={hasta ?? ''}
            className={dateInputClassName}
          />
        </div>

        <button
          type="submit"
          className="px-3 py-1.5 text-sm bg-brand-primary text-white rounded-lg hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
        >
          Buscar
        </button>

        {hasActiveFilters && (
          <a
            href={buildHref({ year, pageSize })}
            className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 transition-colors cursor-pointer"
          >
            Limpiar filtros
          </a>
        )}
      </form>

      {/* Subtipo chips con conteos */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-gray-400">Tipo:</span>
        <a
          href={buildHref({ year, q, cedis, placa, desde, hasta, pageSize })}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer ${
            !subtipo
              ? 'bg-brand-primary text-white'
              : 'bg-white border border-gray-200 text-gray-600 hover:border-brand-primary hover:text-brand-primary'
          }`}
        >
          Todos · {n(subtypeCounts.total)}
        </a>
        {SUBTIPO_KEYS.map((s) => (
          <a
            key={s}
            href={buildHref({ year, q, cedis, placa, desde, hasta, subtipo: s, pageSize })}
            className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer ${
              subtipo === s
                ? 'bg-brand-primary text-white'
                : 'bg-white border border-gray-200 text-gray-600 hover:border-brand-primary hover:text-brand-primary'
            }`}
          >
            {SUBTIPO_LABELS[s]} · {n(subtypeCounts[s as SubtipoKey])}
          </a>
        ))}
      </div>

      {/* Chips de filtros activos con × individual */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400">Activos:</span>
          {q && (
            <a
              href={buildHref({ year, subtipo, cedis, placa, desde, hasta, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-primary/10 text-brand-primary text-xs rounded-full ring-1 ring-brand-primary/20 hover:bg-brand-primary/20 transition-colors"
            >
              &ldquo;{q}&rdquo; <span aria-hidden>×</span>
            </a>
          )}
          {cedis && (
            <a
              href={buildHref({ year, subtipo, q, placa, desde, hasta, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 text-xs rounded-full ring-1 ring-amber-200 hover:bg-amber-100 transition-colors"
            >
              CEDIS: {cedis} <span aria-hidden>×</span>
            </a>
          )}
          {placa && (
            <a
              href={buildHref({ year, subtipo, q, cedis, desde, hasta, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 text-slate-700 text-xs rounded-full ring-1 ring-slate-200 hover:bg-slate-100 transition-colors"
            >
              Placa: {placa} <span aria-hidden>×</span>
            </a>
          )}
          {(desde || hasta) && (
            <a
              href={buildHref({ year, subtipo, q, cedis, placa, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full ring-1 ring-blue-200 hover:bg-blue-100 transition-colors"
            >
              {desde && hasta
                ? `${desde} – ${hasta}`
                : desde
                ? `Desde ${desde}`
                : `Hasta ${hasta}`} <span aria-hidden>×</span>
            </a>
          )}
          {subtipo && (
            <a
              href={buildHref({ year, q, cedis, placa, desde, hasta, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full ring-1 ring-gray-200 hover:bg-gray-200 transition-colors"
            >
              {SUBTIPO_LABELS[subtipo] ?? subtipo} <span aria-hidden>×</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
