import { NuevaPlaneacionModal } from './nueva-planeacion-modal';

interface PlanningEmptyStateProps {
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
}

export function PlanningEmptyState({
  hasFilters,
  technicians,
  cedisList,
  vehicles,
  nextOds,
}: PlanningEmptyStateProps) {
  return (
    <div className="flex flex-col items-center gap-5 py-20">
      <div className="flex h-14 w-14 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
        <span className="text-lg font-semibold">PL</span>
      </div>
      <div className="max-w-sm text-center">
        <p className="mb-2 text-base font-semibold text-slate-800">
          {hasFilters ? 'Sin resultados para este filtro' : 'Crea tu primera planeación'}
        </p>
        <p className="text-sm leading-relaxed text-slate-400">
          {hasFilters
            ? 'Intenta ajustar los filtros o limpiar la búsqueda.'
            : 'Agrega filas para organizar ODTs, responsables, fechas, vehículos y recursos antes de ejecución.'}
        </p>
      </div>
      <div className="mt-1 flex items-center gap-3">
        {hasFilters ? (
          <a
            href="/planeacion"
            className="inline-flex items-center rounded-md bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-secondary"
          >
            Limpiar filtros
          </a>
        ) : (
          <>
            <NuevaPlaneacionModal
              variant="compact"
              technicians={technicians}
              cedisList={cedisList}
              vehicles={vehicles}
              nextOds={nextOds}
            />
            <button
              type="button"
              className="inline-flex items-center rounded-md border border-slate-300 bg-white px-5 py-2 text-sm text-slate-600 transition-colors hover:bg-slate-50"
            >
              Crear semana
            </button>
          </>
        )}
      </div>
    </div>
  );
}
