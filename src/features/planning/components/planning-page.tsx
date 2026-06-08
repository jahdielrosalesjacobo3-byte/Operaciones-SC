import {
  getActiveCedis,
  getActiveTechnicians,
  getActiveVehicles,
} from '@/server/catalogs/queries';
import { getPlanning, getPlanningByStatus, getNextOdsSuggestion } from '@/server/planning/queries';

import { NuevaPlaneacionModal } from './nueva-planeacion-modal';
import { PlanningEmptyState } from './planning-empty-state';
import { PlanningKpiGrid } from './planning-kpi-grid';
import { PlanningTable } from './planning-table';
import { PlanningToolbar } from './planning-toolbar';
import { PlanningViewTabs } from './planning-view-tabs';

interface PlanningPageProps {
  searchParams: Promise<{ q?: string; status?: string; semana?: string; responsable?: string }>;
}

export async function PlanningPage({ searchParams }: PlanningPageProps) {
  const { q, status, semana, responsable } = await searchParams;
  const query = q?.trim() || undefined;
  const filterStatus = status?.trim() || undefined;
  const filterSemana = semana?.trim() || undefined;
  const filterResponsable = responsable?.trim() || undefined;

  let result;
  let statusCounts;
  let technicians: Awaited<ReturnType<typeof getActiveTechnicians>> = [];
  let cedisList: Awaited<ReturnType<typeof getActiveCedis>> = [];
  let vehicles: Awaited<ReturnType<typeof getActiveVehicles>> = [];
  let nextOds = '';

  try {
    [result, statusCounts, technicians, cedisList, vehicles, nextOds] = await Promise.all([
      getPlanning({
        limit: 100,
        q: query,
        status: filterStatus,
        semana: filterSemana,
        responsable: filterResponsable,
      }),
      getPlanningByStatus(),
      getActiveTechnicians(),
      getActiveCedis(),
      getActiveVehicles(),
      getNextOdsSuggestion(),
    ]);
  } catch {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
        <div className="p-8">
          <h1 className="mb-2 font-heading text-xl font-bold text-brand-text">
            Planeación
          </h1>
          <p className="text-sm text-red-500">
            Error al cargar datos. Intenta nuevamente.
          </p>
        </div>
      </div>
    );
  }

  const { data, meta } = result;
  const hasFilters = !!(query || filterStatus || filterSemana || filterResponsable);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <header className="flex h-[68px] flex-shrink-0 items-center gap-4 border-b border-slate-200 bg-white px-6">
        <div className="min-w-0 flex-1">
          <h1 className="font-heading text-[17px] font-bold leading-tight text-brand-text">
            Planeación
          </h1>
          <p className="mt-0.5 text-[12px] text-slate-400">
            Organiza ODTs, responsables, fechas y recursos antes de ejecución
          </p>
        </div>
        <div className="flex flex-shrink-0 items-center gap-2">
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-slate-50 px-3.5 text-xs text-slate-500 transition-colors hover:bg-slate-100"
            title="Importar desde Excel (utilidad secundaria)"
          >
            Importar
          </button>
          <button
            type="button"
            className="inline-flex h-8 items-center rounded-md border border-slate-300 bg-white px-3.5 text-xs text-slate-700 transition-colors hover:bg-slate-50"
          >
            + Nueva semana
          </button>
          <NuevaPlaneacionModal
            variant="primary"
            technicians={technicians}
            cedisList={cedisList}
            vehicles={vehicles}
            nextOds={nextOds}
          />
        </div>
      </header>

      <PlanningViewTabs active="grid" />

      <div className="min-h-0 flex-1 overflow-auto">
        <PlanningKpiGrid items={statusCounts} activeStatus={filterStatus} />

        <PlanningToolbar
          query={query}
          filterStatus={filterStatus}
          filterSemana={filterSemana}
          filterResponsable={filterResponsable}
          hasFilters={hasFilters}
          technicians={technicians}
          cedisList={cedisList}
          vehicles={vehicles}
          nextOds={nextOds}
          meta={meta}
          count={data.length}
        />

        <div className="px-6 pb-8">
          <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
            {data.length === 0 ? (
              <PlanningEmptyState
                hasFilters={hasFilters}
                technicians={technicians}
                cedisList={cedisList}
                vehicles={vehicles}
                nextOds={nextOds}
              />
            ) : (
              <PlanningTable
                key={data.map((record) => record.id).join('-') || 'empty'}
                records={data}
                technicians={technicians}
                cedisList={cedisList}
                vehicles={vehicles}
                nextOds={nextOds}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
