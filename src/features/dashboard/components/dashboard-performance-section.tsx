import type { ServiceVisitPerformance } from '@/server/stats';
import { formatInteger } from '@/shared/utils/number';

import { DashboardSectionHeading } from './dashboard-section-heading';

interface DashboardPerformanceSectionProps {
  performance: ServiceVisitPerformance;
  year: number;
}

export function DashboardPerformanceSection({
  performance,
  year,
}: DashboardPerformanceSectionProps) {
  const topCedisName = performance.topCedis[0]?.cedis;

  return (
    <section className="mt-12">
      <DashboardSectionHeading
        title={`Servicios, visitas y rendimiento · ${year}`}
        description="Visita = fecha + CEDIS. Rendimiento = servicios / visita."
        stats={
          <>
            <span className="font-semibold text-slate-700">{formatInteger(performance.totalServices)}</span> servicios
            {' · '}
            <span className="font-semibold text-slate-700">{formatInteger(performance.uniqueVisits)}</span> visitas
            {' · '}
            <span className="font-semibold text-slate-700">
              {performance.servicesPerVisit > 0 ? performance.servicesPerVisit.toFixed(1) : '—'}
            </span>{' '}
            svc/visita
            {topCedisName && (
              <>
                {' · '}mejor: <span className="font-semibold text-slate-700">{topCedisName}</span>
              </>
            )}
          </>
        }
      />

      {performance.topCedis.length > 0 ? (
        <div className="grid grid-cols-1 gap-x-14 gap-y-7 lg:grid-cols-2">
          <PerformanceTable
            title="Top rendimiento"
            caption="Mayor servicios por visita · mín. 3 visitas"
            rows={performance.topCedis}
          />
          <PerformanceTable
            title="Bajo rendimiento"
            caption="Menor servicios por visita · mín. 3 visitas"
            rows={performance.bottomCedis}
          />
        </div>
      ) : (
        <p className="text-xs text-slate-500">
          Sin CEDIS con 3 o más visitas para calcular rendimiento.
        </p>
      )}
    </section>
  );
}

interface PerformanceTableProps {
  title: string;
  caption: string;
  rows: ServiceVisitPerformance['topCedis'];
}

const TH_OPEN = 'py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500';

function PerformanceTable({
  title,
  caption,
  rows,
}: PerformanceTableProps) {
  return (
    <div>
      <div className="mb-1.5">
        <h3 className="font-heading text-[11px] font-semibold uppercase tracking-[1.2px] text-slate-600">{title}</h3>
        <p className="mt-0.5 text-[11px] text-slate-500">{caption}</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[400px]" aria-label={`${title} de CEDIS · ${caption}`}>
          <thead>
            <tr className="border-y border-slate-300/60">
              <th scope="col" className={`pr-4 text-left ${TH_OPEN}`}>CEDIS</th>
              <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Svc.</th>
              <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Visitas</th>
              <th scope="col" className={`pl-3 text-right ${TH_OPEN}`}>Svc/visita</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {rows.map((row) => (
              <tr key={row.cedis} className="transition-colors duration-150 hover:bg-indigo-50/40">
                <td
                  className="max-w-[180px] truncate py-2 pr-4 text-xs text-slate-700"
                  title={row.cedis}
                >
                  {row.cedis}
                </td>
                <td className="px-3 py-2 text-right text-xs tabular-nums text-slate-500">
                  {formatInteger(row.services)}
                </td>
                <td className="px-3 py-2 text-right text-xs tabular-nums text-slate-500">
                  {formatInteger(row.visits)}
                </td>
                <td className="py-2 pl-3 text-right text-xs font-semibold tabular-nums text-brand-text">
                  {row.servicesPerVisit.toFixed(1)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
