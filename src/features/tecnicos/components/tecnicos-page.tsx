import { TechnicianDashboardResult } from '@/server/technicians/queries';
import { FilterBar } from './filter-bar';
import { TechniciansKpis } from './technicians-kpis';
import { TechniciansTable } from './technicians-table';
import { TecnicosPaginationControls } from './pagination-controls';

interface TecnicosPageProps {
  result: TechnicianDashboardResult;
  q: string | undefined;
}

export function TecnicosPage({ result, q }: TecnicosPageProps) {
  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="max-w-screen-2xl mx-auto p-6 lg:p-8">

        {/* ── Header ── */}
        <div className="mb-7">
          <h1 className="text-2xl font-bold text-brand-text font-heading tracking-tight">Técnicos</h1>
          <p className="text-sm text-gray-500 mt-1">Carga operativa y asignaciones desde Planeación</p>
        </div>

        {/* ── KPIs ── */}
        <TechniciansKpis
          totalActive={result.totalActive}
          totalWithPlanning={result.totalWithPlanning}
          totalAssignments={result.totalAssignments}
          totalListos={result.totalListos}
        />

        {/* ── Microcopy ── */}
        <p className="text-xs text-gray-400 mb-5">
          Las métricas se calculan con Planeación. El histórico importado aún no tiene técnicos vinculados.
        </p>

        {/* ── Search ── */}
        <FilterBar q={q} pageSize={result.meta.pageSize} count={result.meta.totalCount} />

        {/* ── Table / empty state ── */}
        <TechniciansTable rows={result.technicians} q={q} />

        {/* ── Pagination ── */}
        <TecnicosPaginationControls meta={result.meta} q={q} />

      </div>
    </div>
  );
}
