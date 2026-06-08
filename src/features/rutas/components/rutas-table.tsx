import type { DayRoute } from '@/server/routes/queries';
import { formatNumber, formatDecimal } from '../utils/format';

interface RutasTableProps {
  routes: DayRoute[];
  year: number;
}

export function RutasTable({ routes, year }: RutasTableProps) {
  if (routes.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-16 text-center shadow-sm">
        <p className="text-gray-400 text-sm">Sin operaciones registradas para {year}.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="p-4 border-b border-gray-100 flex items-center justify-between">
        <p className="text-sm font-semibold text-brand-text">{formatNumber(routes.length)} días con ruta</p>
        <p className="text-xs text-gray-400 uppercase tracking-wider font-semibold">Cronológico</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Fecha</th>
              <th className="text-center py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">CEDIS</th>
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Ruta estimada</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Km</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Horas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {routes.map((route) => (
              <tr key={route.date} className="hover:bg-gray-50 transition-colors duration-150">
                <td className="py-3 px-4 text-sm font-semibold text-brand-text whitespace-nowrap tabular-nums font-heading">
                  {route.date}
                </td>
                <td className="py-3 px-4 text-sm text-center tabular-nums text-gray-700">
                  {route.cedisCount}
                </td>
                <td className="py-3 px-4 text-sm text-gray-600 max-w-md">
                  <span className="text-xs text-gray-400">SecureCorp →</span>{' '}
                  {route.cedisRoute.join(' → ')}{' '}
                  <span className="text-xs text-gray-400">→ SecureCorp</span>
                </td>
                <td className="py-3 px-4 text-sm font-semibold text-emerald-600 tabular-nums text-right whitespace-nowrap">
                  {formatDecimal(route.distanceKm)}
                </td>
                <td className="py-3 px-4 text-sm font-semibold text-amber-600 tabular-nums text-right whitespace-nowrap">
                  {formatDecimal(route.estimatedHours)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
