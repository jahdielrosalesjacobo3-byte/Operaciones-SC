import type { TipoFilter } from '@/server/maintenance/queries';

interface FilterParams {
  year: number;
  q?: string;
  tipo?: TipoFilter;
  cedis?: string;
  placa?: string;
  desde?: string;
  hasta?: string;
  pageSize?: number;
  reincidencias?: boolean;
}

// Builds a filter-change href — intentionally omits `page` so any filter change resets to page 1.
// Omits pageSize when it equals the default (20) to keep URLs clean.
function buildHref({ year, q, tipo, cedis, placa, desde, hasta, pageSize, reincidencias }: FilterParams): string {
  const p = new URLSearchParams();
  p.set('year', String(year));
  if (q) p.set('q', q);
  if (tipo) p.set('tipo', tipo);
  if (cedis) p.set('cedis', cedis);
  if (placa) p.set('placa', placa);
  if (desde) p.set('desde', desde);
  if (hasta) p.set('hasta', hasta);
  if (reincidencias) p.set('reincidencias', 'true');
  if (pageSize && pageSize !== 20) p.set('pageSize', String(pageSize));
  return `/mantenimientos?${p.toString()}`;
}

const TIPO_CHIPS: { label: string; value: TipoFilter }[] = [
  { label: 'Todos', value: undefined },
  { label: 'Correctivo', value: 'correctivo' },
  { label: 'Preventivo', value: 'preventivo' },
  { label: 'Otro', value: 'otro' },
];

const dateInputClassName =
  'border border-gray-300 rounded-lg px-2 py-1.5 text-sm w-36 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white text-gray-700';

export function MantenimientosFilterBar({ year, q, tipo, cedis, placa, desde, hasta, pageSize = 20, reincidencias }: FilterParams) {
  const hasActiveFilters = !!(q || tipo || cedis || placa || desde || hasta || reincidencias);

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 mb-4 shadow-sm space-y-3">
      {/* Form: q + cedis + placa + rango de fechas. Tipo se maneja por chips/links para no romper navegación.
          page no se incluye — submit de form siempre va a page 1. */}
      <form method="GET" action="/mantenimientos" className="flex flex-wrap items-center gap-2">
        <input type="hidden" name="year" value={year} />
        {tipo && <input type="hidden" name="tipo" value={tipo} />}
        {reincidencias && <input type="hidden" name="reincidencias" value="true" />}
        {pageSize !== 20 && <input type="hidden" name="pageSize" value={pageSize} />}

        <label htmlFor="mant-q" className="sr-only">Búsqueda (actividad, placa o CEDIS)</label>
        <input
          id="mant-q"
          type="text"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Buscar actividad, placa o CEDIS..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-64 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />
        <label htmlFor="mant-cedis" className="sr-only">CEDIS</label>
        <input
          id="mant-cedis"
          type="text"
          name="cedis"
          defaultValue={cedis ?? ''}
          placeholder="CEDIS..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-40 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />
        <label htmlFor="mant-placa" className="sr-only">Placa</label>
        <input
          id="mant-placa"
          type="text"
          name="placa"
          defaultValue={placa ?? ''}
          placeholder="Placa..."
          className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-32 focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 bg-white"
        />

        <div className="flex items-center gap-1.5">
          <label htmlFor="mant-desde" className="text-xs font-medium text-gray-400">Del</label>
          <input
            id="mant-desde"
            type="date"
            name="desde"
            defaultValue={desde ?? ''}
            className={dateInputClassName}
          />
          <label htmlFor="mant-hasta" className="text-xs font-medium text-gray-400">al</label>
          <input
            id="mant-hasta"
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

      {/* Tipo chips + Reincidencias */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-xs font-medium text-gray-400">Tipo:</span>
        {TIPO_CHIPS.map((chip) => {
          const active = chip.value === tipo && !reincidencias;
          return (
            <a
              key={chip.label}
              href={buildHref({ year, q, cedis, placa, desde, hasta, tipo: chip.value, pageSize })}
              className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer ${
                active
                  ? 'bg-brand-primary text-white'
                  : 'bg-white border border-gray-200 text-gray-600 hover:border-brand-primary hover:text-brand-primary'
              }`}
            >
              {chip.label}
            </a>
          );
        })}
        <a
          href={buildHref({ year, q, cedis, placa, desde, hasta, pageSize, reincidencias: reincidencias ? undefined : true })}
          className={`px-3 py-1 rounded-full text-xs font-semibold transition-colors duration-150 cursor-pointer ${
            reincidencias
              ? 'bg-amber-500 text-white'
              : 'bg-white border border-amber-200 text-amber-600 hover:border-amber-400 hover:text-amber-700'
          }`}
        >
          Reincidencias
        </a>
      </div>

      {/* Chips de filtros activos — cada uno tiene "×" para quitarlo individualmente */}
      {hasActiveFilters && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400">Activos:</span>
          {q && (
            <a
              href={buildHref({ year, tipo, cedis, placa, desde, hasta, pageSize, reincidencias })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-brand-primary/10 text-brand-primary text-xs rounded-full ring-1 ring-brand-primary/20 hover:bg-brand-primary/20 transition-colors"
            >
              &ldquo;{q}&rdquo; <span aria-hidden>×</span>
            </a>
          )}
          {cedis && (
            <a
              href={buildHref({ year, tipo, q, placa, desde, hasta, pageSize, reincidencias })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 text-xs rounded-full ring-1 ring-amber-200 hover:bg-amber-100 transition-colors"
            >
              CEDIS: {cedis} <span aria-hidden>×</span>
            </a>
          )}
          {placa && (
            <a
              href={buildHref({ year, tipo, q, cedis, desde, hasta, pageSize, reincidencias })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-slate-50 text-slate-700 text-xs rounded-full ring-1 ring-slate-200 hover:bg-slate-100 transition-colors"
            >
              Placa: {placa} <span aria-hidden>×</span>
            </a>
          )}
          {(desde || hasta) && (
            <a
              href={buildHref({ year, tipo, q, cedis, placa, pageSize, reincidencias })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-700 text-xs rounded-full ring-1 ring-blue-200 hover:bg-blue-100 transition-colors"
            >
              {desde && hasta
                ? `${desde} – ${hasta}`
                : desde
                ? `Desde ${desde}`
                : `Hasta ${hasta}`} <span aria-hidden>×</span>
            </a>
          )}
          {tipo && (
            <a
              href={buildHref({ year, q, cedis, placa, desde, hasta, pageSize, reincidencias })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-full ring-1 ring-gray-200 hover:bg-gray-200 transition-colors"
            >
              {tipo.charAt(0).toUpperCase() + tipo.slice(1)} <span aria-hidden>×</span>
            </a>
          )}
          {reincidencias && (
            <a
              href={buildHref({ year, q, tipo, cedis, placa, desde, hasta, pageSize })}
              className="inline-flex items-center gap-1 px-2 py-0.5 bg-amber-50 text-amber-700 text-xs rounded-full ring-1 ring-amber-200 hover:bg-amber-100 transition-colors"
            >
              Reincidencias <span aria-hidden>×</span>
            </a>
          )}
        </div>
      )}
    </div>
  );
}
