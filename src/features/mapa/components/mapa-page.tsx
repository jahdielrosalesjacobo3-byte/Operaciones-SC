import type { MapDashboardResult } from '@/server/map/queries';
import OperationalMapLoader from '@/components/map/OperationalMapLoader';
import { YearToggle } from '@/components/YearToggle';
import { MapaFilterBar } from './filter-bar';

function n(value: number): string {
  return value.toLocaleString('es-MX');
}

interface MapaPageProps {
  data: MapDashboardResult;
  filtersActive: boolean;
}

export function MapaPage({ data, filtersActive }: MapaPageProps) {
  const { service, maintenanceType } = data;

  const showMaint = service !== 'installation';
  const showInst = service !== 'maintenance';

  const serviceLabel: Record<string, string> = {
    both: 'Mantenimientos e Instalaciones',
    maintenance: 'Solo Mantenimientos',
    installation: 'Solo Instalaciones',
  };

  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="max-w-screen-2xl mx-auto p-6 lg:p-8">

        {/* Header */}
        <div className="flex items-start justify-between gap-4 mb-6">
          <div>
            <h1 className="text-2xl font-bold text-brand-text font-heading tracking-tight">Mapa operativo</h1>
            <p className="text-sm text-gray-500 mt-1">
              Cobertura por CEDIS · {data.year} · {serviceLabel[service]}
            </p>
          </div>
          <YearToggle
            currentYear={data.year}
            basePath="/mapa"
            otherParams={{
              ...(service !== 'both' ? { service } : {}),
              ...(maintenanceType !== 'all' ? { maintenanceType } : {}),
            }}
          />
        </div>

        {/* Filters */}
        <MapaFilterBar
          year={data.year}
          service={service}
          maintenanceType={maintenanceType}
          availableYears={data.availableYears}
          filtersActive={filtersActive}
        />

        {/* Summary KPIs */}
        <div className="grid grid-cols-2 gap-4 mb-6">
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 border-t-indigo-500">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
              CEDIS en el mapa
            </p>
            <p className="text-3xl font-bold text-indigo-600 tabular-nums font-heading">
              {n(data.totalCedisWithCoords)}
            </p>
          </div>
          <div className="bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 border-t-emerald-500">
            <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
              Total visitas únicas
            </p>
            <p className="text-3xl font-bold text-emerald-600 tabular-nums font-heading">
              {n(data.totalVisits)}
            </p>
          </div>
        </div>

        {/* Map */}
        <div className="bg-white border border-gray-200 rounded-xl shadow-sm overflow-hidden mb-6">
          <div className="px-4 py-3 border-b border-gray-100 flex flex-wrap items-center justify-between gap-3">
            <span className="text-sm font-semibold text-brand-text">Cobertura geográfica</span>
            <div className="flex items-center gap-4">
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-full bg-indigo-500 border-2 border-white shadow-sm" />
                <span className="text-xs text-gray-500">Con actividad</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-full bg-gray-400 border-2 border-white shadow-sm" />
                <span className="text-xs text-gray-500">Sin actividad</span>
              </div>
              <div className="flex items-center gap-1.5">
                <span className="inline-block w-3 h-3 rounded-full bg-amber-400 border-2 border-white shadow-sm" />
                <span className="text-xs text-gray-500">
                  Revisar ubicación
                  {data.cedisNeedsReview > 0 && (
                    <span className="ml-1 font-semibold text-amber-600">({data.cedisNeedsReview})</span>
                  )}
                </span>
              </div>
            </div>
          </div>
          <div className="p-0">
            <OperationalMapLoader items={data.items} />
          </div>
        </div>

        {/* CEDIS table */}
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
          <div className="p-4 border-b border-gray-100 flex items-center justify-between">
            <p className="text-sm font-semibold text-brand-text">{data.items.length} CEDIS</p>
            <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">
              Mayor a menor visitas
            </p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    CEDIS
                  </th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Estado
                  </th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Visitas
                  </th>
                  {showMaint && (
                    <>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Preventivos
                      </th>
                      <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                        Correctivos
                      </th>
                    </>
                  )}
                  {showInst && (
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                      Instalaciones
                    </th>
                  )}
                  <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">
                    Última actividad
                  </th>
                  <th className="text-center py-3 px-4 text-xs font-semibold text-amber-500 uppercase tracking-wide">
                    Revisión
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {data.items.map((item) => (
                  <tr key={item.slug} className="hover:bg-gray-50 transition-colors duration-150">
                    <td className="py-3 px-4">
                      <a
                        href={`/cedis?year=${data.year}&service=${data.service}&maintenanceType=${data.maintenanceType}&cedis=${encodeURIComponent(item.cedis)}`}
                        className="text-sm font-semibold text-brand-text hover:text-brand-primary hover:underline"
                      >
                        {item.cedis}
                      </a>
                      <p className="text-xs text-gray-400">{item.municipality}</p>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-600">{item.state}</td>
                    <td className="py-3 px-4 text-sm font-bold text-brand-text tabular-nums text-right font-heading">
                      {n(item.totalVisits)}
                    </td>
                    {showMaint && (
                      <>
                        <td className="py-3 px-4 text-sm text-sky-600 tabular-nums text-right">
                          {n(item.preventiveVisits)}
                        </td>
                        <td className="py-3 px-4 text-sm text-red-500 tabular-nums text-right">
                          {n(item.correctiveVisits)}
                        </td>
                      </>
                    )}
                    {showInst && (
                      <td className="py-3 px-4 text-sm text-emerald-600 tabular-nums text-right">
                        {n(item.installationVisits)}
                      </td>
                    )}
                    <td className="py-3 px-4 text-sm text-gray-500 text-right whitespace-nowrap">
                      {item.lastActivityDate ?? '—'}
                    </td>
                    <td className="py-3 px-4 text-center">
                      {item.needsReview ? (
                        <span className="inline-block px-2 py-0.5 text-xs font-semibold bg-amber-100 text-amber-700 rounded-full">
                          Revisar
                        </span>
                      ) : (
                        <span className="text-xs text-gray-300">—</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

      </div>
    </div>
  );
}
