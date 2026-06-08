import type {
  CedisCard,
  CedisGrowthRow,
} from '@/server/cedis/queries';
import { formatInteger } from '@/shared/utils/number';

interface CedisRankingsProps {
  year: number;
  serviceLabel: string;
  rankVolume: CedisCard[];
  rankGrowth: CedisGrowthRow[];
  rankCorrectivos: CedisCard[];
  maxVolume: number;
  maxGrowth: number;
  maxCorrectivo: number;
}

export function CedisRankings({
  year,
  serviceLabel,
  rankVolume,
  rankGrowth,
  rankCorrectivos,
  maxVolume,
  maxGrowth,
  maxCorrectivo,
}: CedisRankingsProps) {
  return (
    <div className="mb-8">
      <div className="mb-4">
        <h2 className="mb-1 text-base font-semibold text-brand-text">
          Ranking de demanda por CEDIS
        </h2>
        <p className="text-xs text-gray-400">
          Top 10 · {year} · {serviceLabel}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <RankingCard
          title="Mayor volumen"
          caption="Total de servicios"
          rows={rankVolume.map((item) => ({
            key: item.cedis,
            label: item.cedis,
            value: item.totalServices,
            color: 'bg-indigo-500',
            maxValue: maxVolume,
            textColor: 'text-indigo-700',
          }))}
        />

        <RankingCard
          title="Mayor crecimiento"
          caption="Último mes vs mes anterior"
          rows={rankGrowth.map((item) => ({
            key: item.cedis,
            label: item.cedis,
            value: item.growth,
            color: 'bg-emerald-500',
            maxValue: maxGrowth,
            textColor:
              item.growth > 0
                ? 'text-emerald-600'
                : item.growth < 0
                  ? 'text-red-500'
                  : 'text-gray-400',
          }))}
          emptyText="Sin datos suficientes"
          signed
        />

        <RankingCard
          title="Mayor carga correctiva"
          caption="Mantenimientos correctivos · no incluye instalaciones"
          rows={rankCorrectivos
            .filter((item) => item.correctiveCount > 0)
            .map((item) => ({
              key: item.cedis,
              label: item.cedis,
              value: item.correctiveCount,
              color: 'bg-red-400',
              maxValue: maxCorrectivo,
              textColor: 'text-red-600',
            }))}
          emptyText="Sin datos correctivos"
        />
      </div>
    </div>
  );
}

interface RankingCardRow {
  key: string;
  label: string;
  value: number;
  color: string;
  maxValue: number;
  textColor: string;
}

interface RankingCardProps {
  title: string;
  caption: string;
  rows: RankingCardRow[];
  emptyText?: string;
  signed?: boolean;
}

function RankingCard({
  title,
  caption,
  rows,
  emptyText = 'Sin datos',
  signed = false,
}: RankingCardProps) {
  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <p className="mb-0.5 text-xs font-bold uppercase tracking-wider text-gray-700">
        {title}
      </p>
      <p className="mb-3 text-[11px] text-gray-400">{caption}</p>

      {rows.length === 0 ? (
        <p className="py-4 text-center text-xs text-gray-400">{emptyText}</p>
      ) : (
        <div className="space-y-0.5">
          {rows.map((row, index) => {
            const percentage =
              row.value > 0
                ? Math.round((Math.abs(row.value) / row.maxValue) * 100)
                : 0;

            return (
              <div key={row.key} className="flex items-center gap-2 py-1">
                <span className="w-4 shrink-0 text-right text-[11px] font-bold text-gray-400">
                  {index + 1}
                </span>
                <span
                  className="flex-1 truncate text-xs text-gray-700"
                  title={row.label}
                >
                  {row.label}
                </span>
                <div className="h-1.5 w-14 shrink-0 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${row.color}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <span className={`w-9 shrink-0 text-right text-xs font-bold tabular-nums ${row.textColor}`}>
                  {signed && row.value > 0 ? '+' : ''}
                  {formatInteger(row.value)}
                </span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
