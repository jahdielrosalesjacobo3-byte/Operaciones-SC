import type { NivelCriticidad } from '@/server/analytics/operational-intelligence';
import type {
  CedisCard,
  CedisRecentRecords,
  CedisScoreResult,
} from '@/server/cedis/queries';
import type { CedisLocation } from '@/server/domain/geo';
import { classifyMaintenanceActivity } from '@/server/domain/maintenance';
import { formatInteger } from '@/shared/utils/number';

// ── Nivel badge ───────────────────────────────────────────────────────────────

const nivelStyle: Record<NivelCriticidad, string> = {
  'Crítico': 'bg-red-100 text-red-700',
  'Alto':    'bg-orange-100 text-orange-700',
  'Medio':   'bg-yellow-100 text-yellow-700',
  'Bajo':    'bg-emerald-100 text-emerald-700',
};

const scoreBarColor: Record<NivelCriticidad, string> = {
  'Crítico': 'bg-red-500',
  'Alto':    'bg-orange-400',
  'Medio':   'bg-yellow-400',
  'Bajo':    'bg-emerald-400',
};

const tipoStyle = {
  corrective: 'bg-red-50 text-red-700 ring-1 ring-red-200',
  preventive: 'bg-sky-50 text-sky-700 ring-1 ring-sky-200',
  other:      'bg-gray-100 text-gray-600 ring-1 ring-gray-200',
};

const tipoLabel = { corrective: 'Correctivo', preventive: 'Preventivo', other: 'Otro' } as const;

// ── Metric cell ───────────────────────────────────────────────────────────────

function Metric({
  label, value, accent,
}: { label: string; value: string | number; accent?: string }) {
  return (
    <div className="rounded-lg border border-gray-100 bg-gray-50 px-3 py-2.5">
      <p className="text-[10px] font-semibold uppercase tracking-wider text-gray-400">{label}</p>
      <p className={`mt-0.5 text-lg font-bold tabular-nums ${accent ?? 'text-gray-800'}`}>
        {typeof value === 'number' ? formatInteger(value) : value}
      </p>
    </div>
  );
}

// ── Section heading ───────────────────────────────────────────────────────────

function SectionHead({ title, href, hrefLabel }: { title: string; href?: string; hrefLabel?: string }) {
  return (
    <div className="mb-2 flex items-center justify-between">
      <p className="text-xs font-bold uppercase tracking-wider text-gray-500">{title}</p>
      {href && (
        <a
          href={href}
          className="inline-flex items-center gap-1 text-[11px] text-indigo-500 hover:text-indigo-700 hover:underline transition-colors duration-150"
        >
          {hrefLabel ?? 'Ver todos'}
          <svg className="h-2.5 w-2.5" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
            <path d="M2 10L10 2M10 2H4M10 2v6" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </a>
      )}
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

interface CedisDetailPanelProps {
  card: CedisCard;
  scoreData: CedisScoreResult | null;
  recentRecords: CedisRecentRecords;
  geoData: CedisLocation | null;
  year: number;
}

export function CedisDetailPanel({
  card,
  scoreData,
  recentRecords,
  geoData,
  year,
}: CedisDetailPanelProps) {
  const maintParams = new URLSearchParams({ cedis: card.cedis, year: String(year) });
  const instParams  = new URLSearchParams({ cedis: card.cedis, year: String(year) });
  const nivel = scoreData?.nivel ?? 'Bajo';

  return (
    <div className="mb-8 space-y-4">

      {/* ── Header card ─────────────────────────────────────────────────────── */}
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="flex flex-wrap items-start justify-between gap-4 px-5 py-4">

          {/* Left: name + geo */}
          <div className="min-w-0 flex-1">
            <h2 className="text-lg font-bold leading-snug text-gray-900">{card.cedis}</h2>
            {geoData ? (
              <p className="mt-0.5 text-[11px] text-gray-400">
                {[geoData.state, geoData.municipality].filter(Boolean).join(' · ')}
                {geoData.region != null && ` · Región ${geoData.region}`}
                {geoData.ot != null && ` · OT ${geoData.ot}`}
                {geoData.units != null && ` · ${geoData.units} unidades`}
              </p>
            ) : (
              <p className="mt-0.5 text-[11px] text-gray-400">Sin metadata geográfica registrada</p>
            )}
            {card.lastActivityDate && (
              <p className="mt-1 text-[11px] text-gray-400">
                Última actividad: <span className="font-medium text-gray-600">{card.lastActivityDate}</span>
              </p>
            )}
          </div>

          {/* Right: score + nivel */}
          {scoreData && (
            <div className="flex flex-shrink-0 flex-col items-end gap-2">
              <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${nivelStyle[nivel]}`}>
                {nivel}
              </span>
              <div className="flex items-center gap-2">
                <div className="h-2 w-24 overflow-hidden rounded-full bg-gray-100">
                  <div
                    className={`h-full rounded-full ${scoreBarColor[nivel]}`}
                    style={{ width: `${Math.min(scoreData.score, 100)}%` }}
                  />
                </div>
                <span className="text-xs tabular-nums text-gray-500">
                  Score {scoreData.score}
                </span>
              </div>
            </div>
          )}
        </div>

        {/* Metrics grid */}
        <div className="grid grid-cols-3 gap-2 border-t border-gray-100 px-5 py-3 sm:grid-cols-6">
          <Metric label="Correctivos"   value={card.correctiveCount}  accent="text-red-600" />
          <Metric label="Preventivos"   value={card.preventiveCount}  accent="text-sky-600" />
          <Metric label="Instalaciones" value={card.installationCount} accent="text-emerald-600" />
          <Metric label="Reincidencias" value={scoreData?.reincidencias ?? '—'} accent="text-orange-600" />
          <Metric label="Placas únicas" value={scoreData?.placasUnicas ?? '—'} accent="text-gray-700" />
          <Metric label="Visitas únicas" value={card.uniqueVisits}   accent="text-violet-600" />
        </div>

        {/* Reincident plates */}
        {scoreData && scoreData.reincidentePlacas.length > 0 && (
          <div className="border-t border-gray-100 px-5 py-3">
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-orange-600">
              Placas reincidentes ({scoreData.reincidentePlacas.length})
            </p>
            <div className="flex flex-wrap gap-1.5">
              {scoreData.reincidentePlacas.map((placa) => {
                const placaParams = new URLSearchParams({ placa, cedis: card.cedis, year: String(year) });
                return (
                  <a
                    key={placa}
                    href={`/mantenimientos?${placaParams.toString()}`}
                    className="inline-flex rounded-md bg-orange-50 px-2 py-0.5 text-[11px] font-mono font-semibold text-orange-700 ring-1 ring-orange-200 hover:bg-orange-100 transition-colors duration-150 cursor-pointer"
                    title={`Ver mantenimientos de ${placa} en ${card.cedis}`}
                  >
                    {placa}
                  </a>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Recent maintenances ──────────────────────────────────────────────── */}
      {recentRecords.maintenances.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-5 py-3">
            <SectionHead
              title={`Últimos mantenimientos · ${year}`}
              href={`/mantenimientos?${maintParams.toString()}`}
              hrefLabel="Ver todos"
            />
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-y border-gray-100 bg-gray-50">
                <th className="px-5 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Fecha</th>
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Tipo</th>
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Actividad</th>
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Placa</th>
                <th className="px-5 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">ODT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentRecords.maintenances.map((row) => {
                const tipo = classifyMaintenanceActivity(row.actividad);
                return (
                  <tr key={row.id} className="transition-colors duration-150 hover:bg-gray-50">
                    <td className="whitespace-nowrap px-5 py-2 text-xs tabular-nums text-gray-600">
                      {row.fecha.toISOString().slice(0, 10)}
                    </td>
                    <td className="px-3 py-2">
                      <span className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold ${tipoStyle[tipo]}`}>
                        {tipoLabel[tipo]}
                      </span>
                    </td>
                    <td className="max-w-[220px] truncate px-3 py-2 text-xs text-gray-700" title={row.actividad}>
                      {row.actividad}
                    </td>
                    <td className="px-3 py-2 text-xs font-mono font-bold text-gray-800">{row.placa}</td>
                    <td className="px-5 py-2 text-xs tabular-nums text-gray-400">{row.numOdt ?? '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {/* ── Recent installations ─────────────────────────────────────────────── */}
      {recentRecords.installations.length > 0 && (
        <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
          <div className="px-5 py-3">
            <SectionHead
              title={`Últimas instalaciones · ${year}`}
              href={`/instalaciones?${instParams.toString()}`}
              hrefLabel="Ver todas"
            />
          </div>
          <table className="w-full">
            <thead>
              <tr className="border-y border-gray-100 bg-gray-50">
                <th className="px-5 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Fecha</th>
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Actividad</th>
                <th className="px-3 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">Placa</th>
                <th className="px-5 py-2 text-left text-[10px] font-semibold uppercase tracking-wide text-gray-400">ODT</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-50">
              {recentRecords.installations.map((row) => (
                <tr key={row.id} className="transition-colors duration-150 hover:bg-gray-50">
                  <td className="whitespace-nowrap px-5 py-2 text-xs tabular-nums text-gray-600">
                    {row.fecha.toISOString().slice(0, 10)}
                  </td>
                  <td className="max-w-[260px] truncate px-3 py-2 text-xs text-gray-700" title={row.actividad}>
                    {row.actividad}
                  </td>
                  <td className="px-3 py-2 text-xs font-mono font-bold text-gray-800">{row.placa}</td>
                  <td className="px-5 py-2 text-xs tabular-nums text-gray-400">{row.numOdt}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
