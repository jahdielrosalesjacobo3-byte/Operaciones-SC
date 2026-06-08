import type { CedisRankingItem, ServiceFilter, MaintenanceTypeFilter } from '@/server/routes/queries';
import { formatNumber, formatDecimal } from '../utils/format';

interface RutasCedisRankingProps {
  items: CedisRankingItem[];
  skippedCedis: string[];
  year: number;
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
}

export function RutasCedisRanking({
  items,
  skippedCedis,
  year,
  service,
  maintenanceType,
}: RutasCedisRankingProps) {
  return (
    <>
      {items.length > 0 && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-6">
          <div className="p-4 border-b border-gray-100">
            <p className="text-sm font-semibold text-brand-text">CEDIS con mayor carga estimada</p>
            <p className="text-xs text-gray-400 mt-0.5">Top 10 · km asignados = distancia diaria ÷ CEDIS visitados ese día</p>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr className="border-b border-gray-200">
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">#</th>
                  <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">CEDIS</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Días visitado</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Km asignados</th>
                  <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Última visita</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((item, idx) => (
                  <tr key={item.cedis} className="hover:bg-gray-50">
                    <td className="py-3 px-4 text-sm text-gray-400 tabular-nums">{idx + 1}</td>
                    <td className="py-3 px-4">
                      <a
                        href={`/cedis?year=${year}&service=${service}&maintenanceType=${maintenanceType}&cedis=${encodeURIComponent(item.cedis)}`}
                        className="text-sm font-semibold text-brand-text hover:text-brand-primary hover:underline"
                      >
                        {item.cedis}
                      </a>
                    </td>
                    <td className="py-3 px-4 text-sm text-gray-700 tabular-nums text-right">{formatNumber(item.visitDays)}</td>
                    <td className="py-3 px-4 text-sm font-semibold text-emerald-600 tabular-nums text-right">{formatDecimal(item.estimatedShareKm)}</td>
                    <td className="py-3 px-4 text-sm text-gray-500 tabular-nums text-right whitespace-nowrap">
                      {item.lastVisitDate ?? '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {skippedCedis.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-4 py-3 mb-6">
          <p className="text-xs text-amber-700">
            <span className="font-semibold">CEDIS sin coordenadas (omitidos del cálculo):</span>{' '}
            {skippedCedis.join(', ')}
          </p>
        </div>
      )}
    </>
  );
}
