import type { RouteSummary } from '@/server/routes/queries';
import { formatNumber, formatDecimal } from '../utils/format';

interface RutasKpisProps {
  summary: RouteSummary;
}

export function RutasKpis({ summary }: RutasKpisProps) {
  const kpis = [
    { label: 'Días con ruta', value: formatNumber(summary.totalDays), accent: 'border-t-indigo-500', color: 'text-indigo-600', sub: null },
    { label: 'Visitas CEDIS', value: formatNumber(summary.totalVisits), accent: 'border-t-blue-500', color: 'text-blue-600', sub: null },
    { label: 'Km estimados', value: formatDecimal(summary.totalDistanceKm), accent: 'border-t-emerald-500', color: 'text-emerald-600', sub: `~${formatDecimal(summary.averageDistancePerDayKm)} km/día` },
    { label: 'Horas estimadas', value: formatDecimal(summary.totalEstimatedHours), accent: 'border-t-amber-500', color: 'text-amber-600', sub: `~${formatDecimal(summary.averageHoursPerDay)} h/día` },
  ];

  return (
    <div className="grid grid-cols-2 xl:grid-cols-4 gap-4 mb-6">
      {kpis.map(({ label, value, accent, color, sub }) => (
        <div key={label} className={`bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 ${accent}`}>
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">{label}</p>
          <p className={`text-3xl font-bold tabular-nums font-heading ${color}`}>{value}</p>
          {sub && <p className="text-xs text-gray-400 mt-1.5">{sub}</p>}
        </div>
      ))}
    </div>
  );
}
