import type { MonthSummary } from '@/server/routes/queries';
import { formatNumber, formatDecimal } from '../utils/format';

interface RutasMonthlyTableProps {
  rows: MonthSummary[];
}

export function RutasMonthlyTable({ rows }: RutasMonthlyTableProps) {
  if (rows.length === 0) return null;

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden mb-6">
      <div className="p-4 border-b border-gray-100">
        <p className="text-sm font-semibold text-brand-text">Resumen mensual</p>
      </div>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-gray-50">
            <tr className="border-b border-gray-200">
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Mes</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Días con ruta</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Visitas</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Km estimados</th>
              <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Horas estimadas</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((m) => (
              <tr key={m.month} className="hover:bg-gray-50">
                <td className="py-3 px-4 text-sm font-semibold text-gray-900 capitalize">{m.monthName}</td>
                <td className="py-3 px-4 text-sm text-gray-700 tabular-nums text-right">{formatNumber(m.routeDays)}</td>
                <td className="py-3 px-4 text-sm text-gray-700 tabular-nums text-right">{formatNumber(m.visits)}</td>
                <td className="py-3 px-4 text-sm font-semibold text-emerald-600 tabular-nums text-right">{formatDecimal(m.distanceKm)}</td>
                <td className="py-3 px-4 text-sm font-semibold text-amber-600 tabular-nums text-right">{formatDecimal(m.estimatedHours)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
