import type { CedisCard } from '@/server/cedis/queries';
import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';
import { formatInteger } from '@/shared/utils/number';

interface CedisCardsGridProps {
  cards: CedisCard[];
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
}

export function CedisCardsGrid({
  cards,
  service,
  maintenanceType,
}: CedisCardsGridProps) {
  const maxTotal = Math.max(...cards.map((card) => card.totalServices), 1);
  const showMaint = service !== 'installation';
  const showInst = service !== 'maintenance';

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
      {cards.map((card) => {
        const barPct = Math.round((card.totalServices / maxTotal) * 100);

        return (
          <div
            key={card.cedis}
            className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition-shadow hover:border-gray-300 hover:shadow-md"
          >
            <div className="mb-0.5 flex items-start justify-between gap-3">
              <h3 className="text-sm font-bold leading-snug text-gray-900">
                {card.cedis}
              </h3>
              <div className="shrink-0 text-right leading-tight">
                <p className="text-xl font-bold tabular-nums text-gray-900">
                  {formatInteger(card.totalServices)}
                </p>
                <p className="text-[10px] font-medium text-gray-400">servicios</p>
              </div>
            </div>

            <p className="mb-1 text-xs font-semibold text-slate-600">
              {formatInteger(card.uniqueVisits)}{' '}
              {card.uniqueVisits === 1 ? 'visita única' : 'visitas únicas'}
            </p>

            <p className="mb-3 min-h-[16px] text-xs text-gray-400">
              {card.lastActivityDate
                ? `Última actividad: ${card.lastActivityDate}`
                : ''}
            </p>

            <div className="mb-4 h-1.5 overflow-hidden rounded-full bg-gray-100">
              <div
                className="h-full rounded-full bg-indigo-400"
                style={{ width: `${barPct}%` }}
              />
            </div>

            <div className="space-y-2">
              {showMaint && maintenanceType !== 'corrective' && (
                <CardMetric label="Preventivos" dotColor="bg-blue-400">
                  {formatInteger(card.preventiveCount)}
                </CardMetric>
              )}

              {showMaint && maintenanceType !== 'preventive' && (
                <CardMetric label="Correctivos" dotColor="bg-red-400">
                  {formatInteger(card.correctiveCount)}
                </CardMetric>
              )}

              {showMaint &&
                maintenanceType === 'all' &&
                card.otherMaintenanceCount > 0 && (
                  <CardMetric label="Otros mant." dotColor="bg-gray-300">
                    {formatInteger(card.otherMaintenanceCount)}
                  </CardMetric>
                )}

              {showInst && (
                <CardMetric label="Instalaciones" dotColor="bg-emerald-400">
                  {formatInteger(card.installationCount)}
                </CardMetric>
              )}

              {service === 'both' && (
                <div className="mt-1 flex items-center justify-between border-t border-gray-100 pt-2">
                  <span className="text-xs font-semibold text-gray-600">
                    Mantenimientos
                  </span>
                  <span className="text-xs font-bold tabular-nums text-gray-900">
                    {formatInteger(card.maintenanceCount)}
                  </span>
                </div>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}

interface CardMetricProps {
  label: string;
  dotColor: string;
  children: React.ReactNode;
}

function CardMetric({ label, dotColor, children }: CardMetricProps) {
  return (
    <div className="flex items-center justify-between">
      <div className="flex items-center gap-2">
        <span className={`h-2 w-2 shrink-0 rounded-full ${dotColor}`} />
        <span className="text-xs text-gray-500">{label}</span>
      </div>
      <span className="text-xs font-semibold tabular-nums text-gray-700">
        {children}
      </span>
    </div>
  );
}
