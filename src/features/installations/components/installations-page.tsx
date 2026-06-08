import { getInstallations, getInstallationSubtypeCounts, getInstallationAnalytics } from '@/server/installations/queries';
import { YearToggle } from '@/components/YearToggle';
import { PageHeader } from '@/shared/components/page-header';
import { InstallationsFilterBar } from './filter-bar';
import { InstallationsPaginationControls } from './pagination-controls';
import { parseInstallationSearchParams } from '../utils/search-params';

function n(value: number): string {
  return value.toLocaleString('es-MX');
}

const SUBTIPO_META = [
  { key: 'instalacion',   label: 'Instalación',   color: 'bg-emerald-500', textColor: 'text-emerald-600', borderTop: 'border-t-emerald-500' },
  { key: 'reinstalacion', label: 'Reinstalación',  color: 'bg-blue-500',    textColor: 'text-blue-600',    borderTop: 'border-t-blue-500'    },
  { key: 'sat',           label: 'SAT',            color: 'bg-amber-500',   textColor: 'text-amber-600',   borderTop: 'border-t-amber-500'   },
  { key: 'quinta',        label: '5ta cámara',     color: 'bg-slate-400',   textColor: 'text-slate-500',   borderTop: 'border-t-slate-400'   },
  { key: 'retiro',        label: 'Retiro',         color: 'bg-red-400',     textColor: 'text-red-600',     borderTop: 'border-t-red-400'     },
  { key: 'otro',          label: 'Otro',           color: 'bg-gray-400',    textColor: 'text-gray-500',    borderTop: 'border-t-gray-300'    },
] as const;

type SubtipoKey = typeof SUBTIPO_META[number]['key'];

export interface InstallationsPageProps {
  searchParams: Promise<{
    q?: string;
    year?: string;
    subtipo?: string;
    cedis?: string;
    placa?: string;
    desde?: string;
    hasta?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export async function InstallationsPage({ searchParams }: InstallationsPageProps) {
  const { query, year, subtipo, cedisFilter, placaFilter, desde, hasta, page, pageSize } = parseInstallationSearchParams(await searchParams);

  const filterContext = { year, q: query, cedis: cedisFilter, placa: placaFilter, desde, hasta };

  let result;
  let subtypeCounts;
  let analytics;
  try {
    [result, subtypeCounts, analytics] = await Promise.all([
      getInstallations({ ...filterContext, page, pageSize, subtipo }),
      getInstallationSubtypeCounts(filterContext),
      getInstallationAnalytics(filterContext),
    ]);
  } catch {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
        <PageHeader title="Instalaciones" subtitle="Análisis operativo" />
        <div className="min-h-0 flex-1 overflow-auto p-6 lg:p-8">
          <p className="text-red-600 text-sm">Error al cargar los datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const { data, meta } = result;

  const maxSubtipo = Math.max(
    subtypeCounts.instalacion, subtypeCounts.reinstalacion, subtypeCounts.sat,
    subtypeCounts.quinta, subtypeCounts.retiro, subtypeCounts.otro, 1,
  );

  const maxMonth = Math.max(1, ...analytics.byMonth.map((m) => m.count));

  const hasFilters = !!(query || subtipo || cedisFilter || placaFilter || desde || hasta);

  const yearToggleParams: Record<string, string> = {};
  if (query) yearToggleParams.q = query;
  if (subtipo) yearToggleParams.subtipo = subtipo;
  if (cedisFilter) yearToggleParams.cedis = cedisFilter;
  if (placaFilter) yearToggleParams.placa = placaFilter;
  if (desde) yearToggleParams.desde = desde;
  if (hasta) yearToggleParams.hasta = hasta;
  if (pageSize !== 20) yearToggleParams.pageSize = String(pageSize);
  // page omitido — cambiar year resetea a page 1

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Instalaciones"
        subtitle={`Análisis operativo · ${year}${cedisFilter ? ` · ${cedisFilter}` : ''}`}
        actions={<YearToggle currentYear={year} basePath="/instalaciones" otherParams={yearToggleParams} />}
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="max-w-screen-2xl mx-auto p-6 lg:p-8">

        {/* ── KPI row ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-7 gap-4 mb-8">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 border-t-4 border-t-brand-primary col-span-1">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2">Total</p>
            <p className="text-2xl font-bold text-brand-primary tabular-nums font-heading">{n(subtypeCounts.total)}</p>
          </div>
          {SUBTIPO_META.map(({ key, label, textColor, borderTop }) => (
            <div key={key} className={`bg-white rounded-xl border border-gray-200 shadow-sm p-4 border-t-4 ${borderTop}`}>
              <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2 leading-tight">{label}</p>
              <p className={`text-2xl font-bold tabular-nums font-heading ${textColor}`}>{n(subtypeCounts[key as SubtipoKey])}</p>
            </div>
          ))}
        </div>

        {/* ── Distribución + Rankings ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">

          {/* Distribución por subtipo */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <p className="text-xs font-bold text-brand-text uppercase tracking-wider mb-4">Distribución por subtipo</p>
            <div className="space-y-2">
              {SUBTIPO_META.map(({ key, label, color }) => {
                const count = subtypeCounts[key as SubtipoKey];
                const pct = subtypeCounts.total > 0 ? (count / subtypeCounts.total) * 100 : 0;
                const barPct = count > 0 ? (count / maxSubtipo) * 100 : 0;
                const isActive = subtipo === key;
                return (
                  <div
                    key={key}
                    className={`flex items-center gap-3 rounded-lg px-2 py-1.5 transition-colors duration-150 ${isActive ? 'bg-brand-bg ring-1 ring-inset ring-brand-primary/20' : ''}`}
                  >
                    <span className={`text-xs font-medium w-28 shrink-0 ${isActive ? 'text-brand-text font-semibold' : 'text-gray-600'}`}>
                      {label}
                    </span>
                    <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden min-w-[40px]">
                      <div className={`h-full rounded-full transition-all ${color}`} style={{ width: `${barPct}%` }} />
                    </div>
                    <span className="text-xs tabular-nums font-semibold text-gray-700 w-10 text-right shrink-0">{n(count)}</span>
                    <span className="text-xs tabular-nums text-gray-400 w-12 text-right shrink-0">{pct.toFixed(1)}%</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Top CEDIS */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <p className="text-xs font-bold text-brand-text uppercase tracking-wider">Top CEDIS</p>
              <p className="text-[11px] text-gray-400">{n(analytics.cedisUnicos)} CEDIS atendidos · {n(analytics.placasUnicas)} placas únicas</p>
            </div>
            <table className="w-full">
              <tbody className="divide-y divide-gray-50">
                {analytics.topCedis.map((row, i) => (
                  <tr key={row.cedis} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="py-2 pl-5 pr-2 text-[11px] font-bold text-gray-400 w-6">{i + 1}</td>
                    <td className="py-2 px-2 text-xs text-gray-700 truncate max-w-[140px]" title={row.cedis}>{row.cedis}</td>
                    <td className="py-2 pr-5 text-xs tabular-nums font-bold text-brand-primary text-right">{n(row.count)}</td>
                  </tr>
                ))}
                {analytics.topCedis.length === 0 && (
                  <tr><td colSpan={3} className="py-6 text-center text-xs text-gray-400">Sin datos</td></tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Volumen mensual */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <p className="text-xs font-bold text-brand-text uppercase tracking-wider">Volumen mensual</p>
            <p className="text-[11px] text-gray-400 mb-4">Instalaciones por mes · {year}</p>
            {analytics.byMonth.length === 0 ? (
              <p className="py-4 text-center text-xs text-gray-400">Sin datos</p>
            ) : (
              <div className="space-y-1.5">
                {analytics.byMonth.map((row) => {
                  const barPct = maxMonth > 0 ? (row.count / maxMonth) * 100 : 0;
                  return (
                    <div key={row.mes} className="flex items-center gap-3">
                      <span className="text-xs font-medium text-gray-600 w-10 shrink-0 capitalize">{row.mesNombre.slice(0, 3)}</span>
                      <div className="flex-1 h-1.5 bg-gray-100 rounded-full overflow-hidden min-w-[40px]">
                        <div className="h-full rounded-full bg-brand-primary transition-all" style={{ width: `${barPct}%` }} />
                      </div>
                      <span className="text-xs tabular-nums font-semibold text-gray-700 w-8 text-right shrink-0">{n(row.count)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

        </div>

        {/* ── Filtros avanzados ── */}
        <InstallationsFilterBar
          year={year}
          q={query}
          subtipo={subtipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
          pageSize={pageSize}
          subtypeCounts={subtypeCounts}
        />

        {/* ── Paginación (superior) ── */}
        <InstallationsPaginationControls
          page={meta.page}
          pageSize={meta.pageSize}
          totalPages={meta.totalPages}
          totalCount={meta.total}
          year={year}
          q={query}
          subtipo={subtipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
        />

        {/* ── Tabla ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mt-2">
          {data.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-gray-400">
                {hasFilters
                  ? `No hay instalaciones para los filtros seleccionados en ${year}.`
                  : `No hay instalaciones registradas en ${year}.`}
              </p>
              {hasFilters && (
                <a
                  href={`/instalaciones?year=${year}`}
                  className="inline-block text-xs text-brand-primary hover:underline"
                >
                  Limpiar filtros
                </a>
              )}
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200 bg-gray-50">
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">ODT</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Fecha</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Actividad</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">CEDIS</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Placa</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Tipo</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.map((record) => (
                    <tr key={record.id} className="hover:bg-gray-50 transition-colors duration-150">
                      <td className="py-2.5 px-4 text-xs text-gray-400 tabular-nums">{record.numOdt ?? '—'}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                        {record.fecha.toISOString().slice(0, 10)}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-700 max-w-[220px] truncate" title={record.actividad}>
                        {record.actividad}
                      </td>
                      <td className="py-2.5 px-4 text-xs text-gray-700">{record.cedis}</td>
                      <td className="py-2.5 px-4 text-xs font-mono font-bold text-brand-text">{record.placa}</td>
                      <td className="py-2.5 px-4 text-xs text-gray-400">{record.tipo ?? '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Paginación (inferior) ── */}
        <InstallationsPaginationControls
          page={meta.page}
          pageSize={meta.pageSize}
          totalPages={meta.totalPages}
          totalCount={meta.total}
          year={year}
          q={query}
          subtipo={subtipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
        />

        </div>
      </div>
    </div>
  );
}
