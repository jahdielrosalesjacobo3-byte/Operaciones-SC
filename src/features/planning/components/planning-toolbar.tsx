import {
  PLANNING_STATUS_LABEL,
  PLANNING_STATUS_OPTIONS,
} from '@/features/planning/constants/planning-status';

import { NuevaPlaneacionModal } from './nueva-planeacion-modal';

interface PlanningToolbarProps {
  query?: string;
  filterStatus?: string;
  filterSemana?: string;
  filterResponsable?: string;
  hasFilters: boolean;
  technicians: { id: number; name: string }[];
  cedisList: {
    id: number;
    name: string;
    municipality: string | null;
    state: string | null;
  }[];
  vehicles: { id: number; name: string; plate: string | null }[];
  nextOds?: string;
  meta: { total: number };
  count: number;
}

export function PlanningToolbar({
  query,
  filterStatus,
  filterSemana,
  filterResponsable,
  hasFilters,
  technicians,
  cedisList,
  vehicles,
  nextOds,
  meta,
  count,
}: PlanningToolbarProps) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-2 px-6 pb-3 pt-3">
        <form
          method="GET"
          action="/planeacion"
          className="flex min-w-0 flex-1 flex-wrap items-center gap-2"
        >
          {filterResponsable && (
            <input type="hidden" name="responsable" value={filterResponsable} />
          )}
          <input
            type="text"
            name="q"
            defaultValue={query ?? ''}
            placeholder="Buscar por ODT, actividad, CEDIS o responsable..."
            className="h-[34px] w-72 rounded-md border border-slate-300 bg-white px-3 text-sm transition-colors focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/30"
          />
          <select
            name="status"
            defaultValue={filterStatus ?? ''}
            className="h-[34px] rounded-md border border-slate-300 bg-white px-3 text-sm text-slate-700 focus:border-blue-500 focus:outline-none"
          >
            <option value="">Estatus</option>
            {PLANNING_STATUS_OPTIONS.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </select>
          <input
            type="text"
            name="semana"
            defaultValue={filterSemana ?? ''}
            placeholder="Semana (ej. S-21)"
            className="h-[34px] w-36 rounded-md border border-slate-300 bg-white px-3 text-sm transition-colors focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary/30"
          />
          <button
            type="submit"
            className="h-[34px] rounded-md border border-slate-300 bg-white px-3.5 text-sm text-slate-700 transition-colors hover:bg-slate-50"
          >
            Buscar
          </button>
          {hasFilters && (
            <a
              href="/planeacion"
              className="inline-flex h-[34px] items-center px-3 text-sm text-slate-400 transition-colors hover:text-slate-600"
            >
              Limpiar
            </a>
          )}
        </form>

        <NuevaPlaneacionModal
          variant="compact"
          technicians={technicians}
          cedisList={cedisList}
          vehicles={vehicles}
          nextOds={nextOds}
        />
      </div>

      <p className="px-6 pb-2 text-[11px] text-slate-400">
        {meta.total === 0 ? 'Sin registros' : `${count} de ${meta.total} registros`}
        {filterResponsable && ` · Responsable: ${filterResponsable}`}
        {filterStatus &&
          ` · Estatus: ${PLANNING_STATUS_LABEL[filterStatus] ?? filterStatus}`}
        {filterSemana && ` · Semana: ${filterSemana}`}
        {query && ` · Búsqueda: "${query}"`}
      </p>
    </>
  );
}
