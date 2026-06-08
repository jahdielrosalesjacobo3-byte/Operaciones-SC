import { getMaintenances, getMaintenanceAnalytics } from '@/server/maintenance/queries';
import { YearToggle } from '@/components/YearToggle';
import { PageHeader } from '@/shared/components/page-header';
import { MantenimientosFilterBar } from './filter-bar';
import { MantenimientosPaginationControls } from './pagination-controls';
import { parseMaintenanceSearchParams } from '../utils/search-params';

function getTipo(actividad: string): 'Correctivo' | 'Preventivo' | 'Otro' {
  const a = actividad.toUpperCase();
  if (a.includes('CORRECTIVO')) return 'Correctivo';
  if (a.includes('PREVENTIVO')) return 'Preventivo';
  return 'Otro';
}

function n(v: number) { return v.toLocaleString('es-MX'); }

function pct(part: number, total: number) {
  return total > 0 ? Math.round((part / total) * 100) : 0;
}

function TipoBadge({ tipo }: { tipo: 'Correctivo' | 'Preventivo' | 'Otro' }) {
  const styles = {
    Correctivo: 'bg-red-50 text-red-700 ring-1 ring-red-200',
    Preventivo: 'bg-brand-primary/10 text-brand-primary ring-1 ring-brand-primary/20',
    Otro: 'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
  };
  return (
    <span className={`inline-flex px-2 py-0.5 rounded-full text-[11px] font-semibold ${styles[tipo]}`}>
      {tipo}
    </span>
  );
}


export interface MantenimientosPageProps {
  searchParams: Promise<{
    q?: string;
    year?: string;
    tipo?: string;
    cedis?: string;
    placa?: string;
    desde?: string;
    hasta?: string;
    page?: string;
    pageSize?: string;
    reincidencias?: string;
  }>;
}

export async function MantenimientosPage({ searchParams }: MantenimientosPageProps) {
  const { query, year, tipo, cedisFilter, placaFilter, desde, hasta, page, pageSize, reincidencias } = parseMaintenanceSearchParams(await searchParams);

  let result;
  let analytics;
  try {
    [result, analytics] = await Promise.all([
      getMaintenances({ page, pageSize, q: query, year, tipo, cedis: cedisFilter, placa: placaFilter, desde, hasta, reincidencias }),
      getMaintenanceAnalytics(year),
    ]);
  } catch {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
        <PageHeader title="Mantenimientos" subtitle="Análisis operativo" />
        <div className="min-h-0 flex-1 overflow-auto p-6 lg:p-8">
          <p className="text-red-600 text-sm">Error al cargar los datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const { data, meta } = result;

  const kpis = [
    { label: 'Total servicios', value: n(analytics.total), color: 'border-t-brand-primary text-brand-primary' },
    { label: 'Correctivos', value: n(analytics.correctivos), color: 'border-t-red-500 text-red-600' },
    { label: 'Preventivos', value: n(analytics.preventivos), color: 'border-t-blue-500 text-blue-600' },
    { label: 'CEDIS atendidos', value: n(analytics.cedisUnicos), color: 'border-t-amber-500 text-amber-600' },
    { label: 'Visitas únicas', value: n(analytics.visitasUnicas), color: 'border-t-slate-400 text-slate-600' },
    { label: 'Placas únicas', value: n(analytics.placasUnicas), color: 'border-t-emerald-500 text-emerald-600' },
  ];

  const pctCorrectivo = pct(analytics.correctivos, analytics.total);
  const pctPreventivo = pct(analytics.preventivos, analytics.total);
  const pctOtro = pct(analytics.otros, analytics.total);

  const yearToggleParams: Record<string, string> = {};
  if (query) yearToggleParams.q = query;
  if (tipo) yearToggleParams.tipo = tipo;
  if (cedisFilter) yearToggleParams.cedis = cedisFilter;
  if (placaFilter) yearToggleParams.placa = placaFilter;
  if (desde) yearToggleParams.desde = desde;
  if (hasta) yearToggleParams.hasta = hasta;
  if (reincidencias) yearToggleParams.reincidencias = 'true';
  if (pageSize !== 20) yearToggleParams.pageSize = String(pageSize);
  // page is intentionally omitted — switching year resets to page 1

  const hasFilters = !!(query || tipo || cedisFilter || placaFilter || desde || hasta || reincidencias);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Mantenimientos"
        subtitle={`Análisis operativo · ${year}`}
        actions={<YearToggle currentYear={year} basePath="/mantenimientos" otherParams={yearToggleParams} />}
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="max-w-screen-2xl mx-auto p-6 lg:p-8">

        {/* ── KPI row ── */}
        <div className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-4 mb-8">
          {kpis.map(({ label, value, color }) => {
            const [borderClass, textClass] = color.split(' ');
            return (
              <div key={label} className={`bg-white rounded-xl border border-gray-200 shadow-sm p-4 border-t-4 ${borderClass}`}>
                <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-2 leading-tight">{label}</p>
                <p className={`text-2xl font-bold tabular-nums font-heading ${textClass}`}>{value}</p>
              </div>
            );
          })}
        </div>

        {/* ── Estado operativo + Rankings ── */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 mb-8">

          {/* Estado operativo */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5">
            <p className="text-xs font-bold text-brand-text uppercase tracking-wider mb-4">Estado operativo</p>
            <div className="space-y-4">
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600 font-medium">Correctivo</span>
                  <span className="font-bold text-red-600 tabular-nums">{pctCorrectivo}%</span>
                </div>
                <div className="h-2 bg-red-100 rounded-full overflow-hidden">
                  <div className="h-full bg-red-500 rounded-full transition-all" style={{ width: `${pctCorrectivo}%` }} />
                </div>
                <p className="text-[11px] text-gray-400 mt-0.5">{n(analytics.correctivos)} servicios</p>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600 font-medium">Preventivo</span>
                  <span className="font-bold text-blue-600 tabular-nums">{pctPreventivo}%</span>
                </div>
                <div className="h-2 bg-blue-100 rounded-full overflow-hidden">
                  <div className="h-full bg-blue-500 rounded-full transition-all" style={{ width: `${pctPreventivo}%` }} />
                </div>
                <p className="text-[11px] text-gray-400 mt-0.5">{n(analytics.preventivos)} servicios</p>
              </div>
              <div>
                <div className="flex justify-between text-xs mb-1">
                  <span className="text-gray-600 font-medium">Otro</span>
                  <span className="font-bold text-gray-500 tabular-nums">{pctOtro}%</span>
                </div>
                <div className="h-2 bg-gray-100 rounded-full overflow-hidden">
                  <div className="h-full bg-gray-400 rounded-full transition-all" style={{ width: `${pctOtro}%` }} />
                </div>
                <p className="text-[11px] text-gray-400 mt-0.5">{n(analytics.otros)} servicios</p>
              </div>
            </div>
          </div>

          {/* Top CEDIS */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <p className="text-xs font-bold text-brand-text uppercase tracking-wider">Top CEDIS</p>
              <p className="text-[11px] text-gray-400">Mayor volumen de mantenimientos</p>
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

          {/* Top Placas */}
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
            <div className="px-5 pt-4 pb-2">
              <p className="text-xs font-bold text-brand-text uppercase tracking-wider">Top Placas</p>
              <p className="text-[11px] text-gray-400">Mayor número de servicios por unidad</p>
            </div>
            <table className="w-full">
              <tbody className="divide-y divide-gray-50">
                {analytics.topPlacas.map((row, i) => (
                  <tr key={row.placa} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="py-2 pl-5 pr-2 text-[11px] font-bold text-gray-400 w-6">{i + 1}</td>
                    <td className="py-2 px-2 text-xs font-mono font-bold text-gray-800">{row.placa}</td>
                    <td className="py-2 pr-5 text-xs tabular-nums font-bold text-brand-primary text-right">{n(row.count)}</td>
                  </tr>
                ))}
                {analytics.topPlacas.length === 0 && (
                  <tr><td colSpan={3} className="py-6 text-center text-xs text-gray-400">Sin datos</td></tr>
                )}
              </tbody>
            </table>
          </div>

        </div>

        {/* ── Filtros avanzados ── */}
        <MantenimientosFilterBar
          year={year}
          q={query}
          tipo={tipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
          pageSize={pageSize}
          reincidencias={reincidencias}
        />

        {/* ── Paginación (superior) ── */}
        <MantenimientosPaginationControls
          page={meta.page}
          pageSize={meta.pageSize}
          totalPages={meta.totalPages}
          totalCount={meta.total}
          year={year}
          q={query}
          tipo={tipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
          reincidencias={reincidencias}
        />

        {/* ── Tabla ── */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mt-2">
          {data.length === 0 ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-sm text-gray-400">
                {reincidencias
                  ? `No hay mantenimientos reincidentes para los filtros seleccionados en ${year}.`
                  : hasFilters
                  ? `No hay mantenimientos para los filtros seleccionados en ${year}.`
                  : `No hay mantenimientos registrados en ${year}.`}
              </p>
              {hasFilters && (
                <a
                  href={`/mantenimientos?year=${year}`}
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
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Tipo</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Actividad</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">CEDIS</th>
                    <th className="text-left py-3 px-4 text-[11px] font-semibold text-gray-400 uppercase tracking-wide">Placa</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.map((record) => {
                    const tipo = getTipo(record.actividad);
                    return (
                      <tr key={record.id} className="hover:bg-gray-50 transition-colors duration-150">
                        <td className="py-2.5 px-4 text-xs text-gray-400 tabular-nums">{record.numOdt ?? '—'}</td>
                        <td className="py-2.5 px-4 text-xs text-gray-600 whitespace-nowrap tabular-nums">
                          {record.fecha.toISOString().slice(0, 10)}
                        </td>
                        <td className="py-2.5 px-4">
                          <TipoBadge tipo={tipo} />
                        </td>
                        <td className="py-2.5 px-4 text-xs text-gray-700 max-w-[220px] truncate" title={record.actividad}>
                          {record.actividad}
                        </td>
                        <td className="py-2.5 px-4 text-xs text-gray-700">{record.cedis}</td>
                        <td className="py-2.5 px-4 text-xs font-mono font-bold text-brand-text">{record.placa}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* ── Paginación (inferior) ── */}
        <MantenimientosPaginationControls
          page={meta.page}
          pageSize={meta.pageSize}
          totalPages={meta.totalPages}
          totalCount={meta.total}
          year={year}
          q={query}
          tipo={tipo}
          cedis={cedisFilter}
          placa={placaFilter}
          desde={desde}
          hasta={hasta}
          reincidencias={reincidencias}
        />

        </div>
      </div>
    </div>
  );
}
