import Link from 'next/link';
import { getValidacionKpis, getInventarioKpis, getValidacionRecords, getValidacionFilters } from '@/server/validation/queries';
import { getValidationCaptureOptions } from '@/server/validation/options';
import { parseValidacionSearchParams } from '../utils/search-params';
import { ValidacionFilterBar } from './filter-bar';
import { ValidacionPaginationControls } from './pagination-controls';
import { InventoryView } from './inventory-view';
import { OperationalStatusView } from './operational-status-view';
import { CaptureInventoryForm } from './capture-inventory-form';
import { CaptureOperationalForm } from './capture-operational-form';
import { KpiCard } from '@/shared/components/kpi-card';
import type { ValidationView, ValidationSection, ValidationService } from '../types';

interface ValidacionPageProps {
  searchParams: Promise<{
    section?: string;
    view?: string;
    q?: string;
    servicio?: string;
    tecnico?: string;
    unidad?: string;
    ticket?: string;
    year?: string;
    page?: string;
    pageSize?: string;
  }>;
}

// Build href preserving view when switching sections
function buildSectionHref(section: ValidationSection, view: ValidationView): string {
  return `/validacion?section=${section}&view=${view}`;
}

// Build href preserving section + historial filters when switching views
function buildViewHref(
  view: ValidationView,
  section: ValidationSection,
  params: {
    q?: string;
    servicio?: string;
    tecnico?: string;
    unidad?: string;
    ticket?: string;
    year?: number;
    pageSizeNum: number;
  }
): string {
  const p = new URLSearchParams();
  p.set('section', section);
  p.set('view', view);
  if (section === 'historial') {
    if (params.q) p.set('q', params.q);
    if (params.servicio && view === 'inventario') p.set('servicio', params.servicio);
    if (params.tecnico) p.set('tecnico', params.tecnico);
    if (params.unidad) p.set('unidad', params.unidad);
    if (params.ticket) p.set('ticket', params.ticket);
    if (params.year) p.set('year', String(params.year));
    if (params.pageSizeNum !== 20) p.set('pageSize', String(params.pageSizeNum));
  }
  return `/validacion?${p.toString()}`;
}

const SECTION_TABS: { section: ValidationSection; label: string }[] = [
  { section: 'captura', label: 'Captura' },
  { section: 'historial', label: 'Historial' },
];

const VIEW_TABS: { view: ValidationView; label: string }[] = [
  { view: 'inventario', label: 'Inventario Técnico' },
  { view: 'estado', label: 'Estado Operativo' },
];

export async function ValidacionPage({ searchParams }: ValidacionPageProps) {
  const {
    filterSection,
    filterView,
    query,
    filterServicio,
    filterTecnico,
    filterUnidad,
    filterTicket,
    filterYear,
    filterDesde,
    filterHasta,
    pageNum,
    pageSizeNum,
  } = parseValidacionSearchParams(await searchParams);

  const isCaptura = filterSection === 'captura';

  const hasFilters = !!(query || filterServicio || filterTecnico || filterUnidad || filterTicket || filterYear || filterDesde || filterHasta);

  const queryParams = {
    view: filterView,
    q: query,
    servicio: filterServicio,
    tecnico: filterTecnico,
    unidad: filterUnidad,
    ticket: filterTicket,
    year: filterYear,
    desde: filterDesde,
    hasta: filterHasta,
    page: pageNum,
    pageSize: pageSizeNum,
  };

  // Fetch in parallel: captura needs options, historial needs records + kpis + filters
  const [captureOptions, kpis, inventarioKpis, result, filters] = isCaptura
    ? await Promise.all([
        getValidationCaptureOptions(),
        Promise.resolve(null),
        Promise.resolve(null),
        Promise.resolve(null),
        Promise.resolve(null),
      ])
    : await Promise.all([
        Promise.resolve(null),
        filterView === 'estado' ? getValidacionKpis(queryParams) : Promise.resolve(null),
        filterView === 'inventario' ? getInventarioKpis(queryParams) : Promise.resolve(null),
        getValidacionRecords(queryParams),
        getValidacionFilters(filterView),
      ]);

  const rows = result?.rows ?? [];
  const total = result?.total ?? 0;
  const page = result?.page ?? 1;
  const totalPages = result?.totalPages ?? 1;

  const sharedViewParams = {
    q: query,
    servicio: filterServicio,
    tecnico: filterTecnico,
    unidad: filterUnidad,
    ticket: filterTicket,
    year: filterYear,
    desde: filterDesde,
    hasta: filterHasta,
    pageSizeNum,
  };

  // Today's date for capture forms (server-side so no hydration mismatch)
  const defaultDate = new Date().toISOString().split('T')[0];

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      {/* Header */}
      <div className="flex-shrink-0 border-b border-slate-200 bg-white">
        <div className="flex h-[60px] items-center justify-between px-6">
          <div>
            <h1 className="font-heading text-[17px] font-bold text-brand-text leading-none">Validación</h1>
            <p className="text-[11px] text-gray-400 mt-0.5">Inventario técnico y estado operativo de unidades</p>
          </div>
        </div>

        {/* Primary nav: Captura / Historial */}
        <div className="flex items-end px-6">
          {SECTION_TABS.map(({ section, label }) => {
            const isActive = filterSection === section;
            return (
              <Link
                key={section}
                href={buildSectionHref(section, filterView)}
                aria-current={isActive ? 'page' : undefined}
                className={`relative mr-1 px-4 py-2.5 text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1 rounded-t-lg ${
                  isActive
                    ? 'text-brand-primary bg-brand-bg border-x border-t border-slate-200 after:absolute after:bottom-[-1px] after:left-0 after:right-0 after:h-px after:bg-brand-bg'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-gray-50'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Secondary nav: Inventario Técnico / Estado Operativo */}
      <div className="flex-shrink-0 bg-brand-bg border-b border-slate-200 px-6">
        <nav className="flex gap-1 pt-3" aria-label="Vista de validación">
          {VIEW_TABS.map(({ view, label }) => {
            const isActive = filterView === view;
            return (
              <Link
                key={view}
                href={buildViewHref(view, filterSection, sharedViewParams)}
                aria-current={isActive ? 'page' : undefined}
                className={`px-3 py-1.5 text-xs font-medium rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary mb-2 ${
                  isActive
                    ? 'bg-white text-brand-primary ring-1 ring-slate-200 shadow-sm'
                    : 'text-gray-500 hover:text-gray-700 hover:bg-white/60'
                }`}
              >
                {label}
              </Link>
            );
          })}
        </nav>
      </div>

      {/* Content */}
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-screen-2xl p-6">
          {isCaptura && captureOptions ? (
            /* ── CAPTURA ── */
            filterView === 'inventario' ? (
              <CaptureInventoryForm defaultDate={defaultDate} options={captureOptions} />
            ) : (
              <CaptureOperationalForm defaultDate={defaultDate} options={captureOptions} />
            )
          ) : (
            /* ── HISTORIAL ── */
            <div className="space-y-4">
              {/* KPI Cards */}
              {filterView === 'inventario' && inventarioKpis && (
                <div className="grid grid-cols-3 gap-3">
                  <KpiCard
                    label="Total registros"
                    value={inventarioKpis.total}
                    href="/validacion?section=historial&view=inventario"
                    aria-label="Ver todos los registros de inventario"
                  />
                  <KpiCard label="Total piezas" value={inventarioKpis.totalPiezas} />
                  <KpiCard label="Tipos de equipo" value={inventarioKpis.tiposUsados} sub="distintos registrados" />
                </div>
              )}
              {filterView === 'estado' && kpis && (
                <div className="grid grid-cols-3 gap-3">
                  <KpiCard
                    label="Total monitoreos"
                    value={kpis.total}
                    href="/validacion?section=historial&view=estado"
                    aria-label="Ver todos los registros de estado operativo"
                  />
                  <KpiCard label="Completos" value={kpis.completos} />
                  <KpiCard label="Incompletos" value={kpis.incompletos} sub="con ítems pendientes" />
                </div>
              )}

              {/* Filter Bar */}
              <ValidacionFilterBar
                view={filterView}
                q={query}
                servicio={filterServicio as ValidationService | undefined}
                tecnico={filterTecnico}
                unidad={filterUnidad}
                ticket={filterTicket}
                year={filterYear}
                desde={filterDesde}
                hasta={filterHasta}
                pageSizeNum={pageSizeNum}
                hasFilters={hasFilters}
                tecnicos={filters?.tecnicos ?? []}
                years={filters?.years ?? []}
              />

              {/* Table */}
              <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
                {filterView === 'inventario' ? (
                  <InventoryView rows={rows} hasFilters={hasFilters} />
                ) : (
                  <OperationalStatusView rows={rows} hasFilters={hasFilters} />
                )}

                {rows.length > 0 && (
                  <div className="border-t border-gray-100 px-4">
                    <ValidacionPaginationControls
                      view={filterView}
                      page={page}
                      pageSize={pageSizeNum}
                      totalPages={totalPages}
                      totalCount={total}
                      q={query}
                      servicio={filterServicio as ValidationService | undefined}
                      tecnico={filterTecnico}
                      unidad={filterUnidad}
                      ticket={filterTicket}
                      year={filterYear}
                      desde={filterDesde}
                      hasta={filterHasta}
                    />
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
