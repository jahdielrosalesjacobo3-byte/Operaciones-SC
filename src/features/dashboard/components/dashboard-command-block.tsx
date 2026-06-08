import Link from 'next/link';

import { formatDecimal, formatInteger } from '@/shared/utils/number';
import type {
  CedisCriticalityRow,
  FixedTechnicianRecommendation,
  OperationalOverview,
  VehicleIncidentRow,
} from '@/server/analytics/operational-intelligence';

// ── Alertas "Requiere atención" ───────────────────────────────────────────────
// Misma lógica de selección que vivía en dashboard-intelligence; solo cambió de
// superficie (panel claro → zona de mando oscura).

type AlertSeverity = 'critical' | 'high' | 'medium';

export interface CommandAlert {
  key: string;
  severity: AlertSeverity;
  label: string;
  entity: string;
  reason: string;
  href?: string;
}

interface BuildAlertsInput {
  overview: OperationalOverview;
  criticalCedis: CedisCriticalityRow[];
  vehicleIncidents: VehicleIncidentRow[];
  recommendations: FixedTechnicianRecommendation[];
  year: number;
}

export function buildAttentionAlerts({
  overview,
  criticalCedis,
  vehicleIncidents,
  recommendations,
  year,
}: BuildAlertsInput): CommandAlert[] {
  const alerts: CommandAlert[] = [];

  // 1. CEDIS sin técnico fijo (Alta / Crítica) — top 2
  for (const r of recommendations.slice(0, 2)) {
    alerts.push({
      key: `reco-${r.cedis}`,
      severity: r.nivel === 'Crítico' ? 'critical' : 'high',
      label: 'Sin técnico asignado',
      entity: r.cedis,
      reason: `${r.nivel} · ${formatInteger(r.correctivos)} correctivos`,
      href: `/mantenimientos?${new URLSearchParams({ cedis: r.cedis, year: String(year) }).toString()}`,
    });
  }

  // 2. CEDIS Crítico no cubierto por recomendaciones
  const recoCedisSet = new Set(recommendations.map(r => r.cedis));
  const topCritical = criticalCedis.find(c => c.nivel === 'Crítico' && !recoCedisSet.has(c.cedis));
  if (topCritical && alerts.length < 5) {
    alerts.push({
      key: `critical-${topCritical.cedis}`,
      severity: 'critical',
      label: 'Alta criticidad',
      entity: topCritical.cedis,
      reason: `Score ${topCritical.score} · ${formatInteger(topCritical.totalServices)} servicios`,
      href: `/mantenimientos?${new URLSearchParams({ cedis: topCritical.cedis, year: String(year) }).toString()}`,
    });
  }

  // 3. Vehículo con correctivos recurrentes (≥ 3)
  const topVehicle = vehicleIncidents[0];
  if (topVehicle && topVehicle.correctivos >= 3 && alerts.length < 5) {
    alerts.push({
      key: `vehicle-${topVehicle.placa}`,
      severity: topVehicle.correctivos >= 5 ? 'critical' : 'high',
      label: 'Correctivos recurrentes',
      entity: topVehicle.placa,
      reason: `${formatInteger(topVehicle.correctivos)} correctivos · ${topVehicle.cedis}`,
      href: `/mantenimientos?${new URLSearchParams({ placa: topVehicle.placa, year: String(year), tipo: 'correctivo' }).toString()}`,
    });
  }

  // 4. Reincidencias elevadas (≥ 5 unidades)
  if (overview.reincidenciasCount >= 5 && alerts.length < 5) {
    alerts.push({
      key: 'reincidencias',
      severity: 'medium',
      label: 'Reincidencias detectadas',
      entity: `${formatInteger(overview.reincidenciasCount)} unidades`,
      reason: 'Placa + CEDIS con más de 1 servicio en el año',
      href: `/mantenimientos?${new URLSearchParams({ year: String(year), reincidencias: 'true' }).toString()}`,
    });
  }

  return alerts;
}

// Severidad sobre superficie oscura: dot + texto visible, tonos -300/-400 para
// mantener AA sobre indigo-950 (red-300 ≈ 7.7:1, amber-300 ≈ 10:1).
const severityMeta: Record<AlertSeverity, { label: string; dot: string; text: string }> = {
  critical: { label: 'Crítica', dot: 'bg-red-400',   text: 'text-red-300' },
  high:     { label: 'Alta',    dot: 'bg-amber-400', text: 'text-amber-300' },
  medium:   { label: 'Media',   dot: 'bg-amber-300', text: 'text-amber-300' },
};

// ── Métrica protagonista ──────────────────────────────────────────────────────

type HeroTone = 'neutral' | 'positive' | 'negative';

const HERO_TONE: Record<HeroTone, string> = {
  neutral:  'text-white',
  positive: 'text-emerald-400',
  negative: 'text-red-400',
};

interface HeroStatProps {
  label: string;
  value: string;
  sub?: string;
  href?: string;
  tone?: HeroTone;
}

function HeroStat({ label, value, sub, href, tone = 'neutral' }: HeroStatProps) {
  const inner = (
    <>
      <p className="font-heading text-[10px] font-semibold uppercase tracking-[1.2px] text-slate-400 transition-colors duration-150 group-hover:text-indigo-200">
        {label}
      </p>
      <p className={`mt-1.5 font-heading text-[38px] font-bold leading-none tabular-nums lg:text-[42px] ${HERO_TONE[tone]}`}>
        {value}
      </p>
      {sub && <p className="mt-1.5 text-[11px] text-slate-400">{sub}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={`Ver detalle de ${label}`}
        className="group block rounded-lg focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
      >
        {inner}
      </Link>
    );
  }

  return <div className="group">{inner}</div>;
}

// ── Línea de servicio (texto corrido, no tiles) ───────────────────────────────

function ServiceStat({ label, value }: { label: string; value: React.ReactNode }) {
  return (
    <span className="whitespace-nowrap text-slate-400">
      <span className="font-heading font-semibold text-slate-200">{value}</span>{' '}
      {label}
    </span>
  );
}

// ── Zona de mando ─────────────────────────────────────────────────────────────

interface DashboardCommandBlockProps {
  year: number;
  prevYear: number;
  maintenancesThisYear: number;
  installationsThisYear: number;
  deltaPctYtd: number | null;
  comparableMonthName: string | null;
  /** null = la query de rutas falló; los segmentos km/horas se omiten. */
  kmEstimados: number | null;
  horasEstimadas: number | null;
  visitasUnicas: number;
  cedisActivos: number;
  lastImportDate: string;
  /** null = inteligencia operativa no disponible (query degradada). */
  alerts: CommandAlert[] | null;
}

export function DashboardCommandBlock({
  year,
  prevYear,
  maintenancesThisYear,
  installationsThisYear,
  deltaPctYtd,
  comparableMonthName,
  kmEstimados,
  horasEstimadas,
  visitasUnicas,
  cedisActivos,
  lastImportDate,
  alerts,
}: DashboardCommandBlockProps) {
  const deltaTone: HeroTone =
    deltaPctYtd === null ? 'neutral' : deltaPctYtd >= 0 ? 'positive' : 'negative';
  const deltaValue =
    deltaPctYtd === null ? '—' : `${deltaPctYtd >= 0 ? '+' : ''}${deltaPctYtd.toFixed(1)}%`;
  const deltaSub =
    deltaPctYtd === null
      ? `Sin datos YTD ${prevYear}`
      : comparableMonthName
        ? `vs ${prevYear} · YTD ${comparableMonthName}`
        : `vs ${prevYear} YTD`;

  const separator = <span aria-hidden="true" className="text-white/20">·</span>;

  return (
    <section aria-label={`Zona de mando ${year}`} className="command-block">
      <div className="mx-auto grid max-w-screen-2xl gap-x-12 gap-y-8 px-6 py-7 lg:grid-cols-5 lg:px-8">

        {/* Métricas protagonistas + línea de servicio */}
        <div className="lg:col-span-3">
          <p className="font-heading text-[10px] font-semibold uppercase tracking-[1.2px] text-indigo-300">
            Control operativo · {year}
          </p>

          <div className="mt-6 flex flex-col gap-6 sm:flex-row sm:flex-wrap sm:gap-x-12 sm:gap-y-6">
            <HeroStat
              label={`Mantenimientos ${year}`}
              value={formatInteger(maintenancesThisYear)}
              href={`/mantenimientos?year=${year}`}
            />
            <HeroStat
              label={`Instalaciones ${year}`}
              value={formatInteger(installationsThisYear)}
              href={`/instalaciones?year=${year}`}
            />
            <HeroStat
              label="Variación YTD"
              value={deltaValue}
              sub={deltaSub}
              tone={deltaTone}
            />
          </div>

          <div className="mt-7 flex flex-wrap items-baseline gap-x-2.5 gap-y-1.5 text-[11px] leading-relaxed">
            {kmEstimados !== null && (
              <>
                <ServiceStat label="km estimados" value={formatDecimal(kmEstimados)} />
                {separator}
              </>
            )}
            {horasEstimadas !== null && (
              <>
                <ServiceStat label="horas estimadas" value={formatDecimal(horasEstimadas)} />
                {separator}
              </>
            )}
            <ServiceStat label="visitas únicas" value={formatInteger(visitasUnicas)} />
            {separator}
            <ServiceStat
              label="CEDIS activos"
              value={
                <Link
                  href={`/cedis?year=${year}`}
                  aria-label={`Ver CEDIS activos de ${year}`}
                  className="rounded underline decoration-white/30 underline-offset-2 transition-colors duration-150 hover:text-indigo-200 hover:decoration-indigo-300 focus:outline-none focus-visible:ring-2 focus-visible:ring-indigo-300"
                >
                  {formatInteger(cedisActivos)}
                </Link>
              }
            />
            {separator}
            <span className="whitespace-nowrap text-slate-400">
              Última actividad{' '}
              <span className="font-heading font-semibold text-slate-200">{lastImportDate}</span>
            </span>
          </div>
        </div>

        {/* Requiere atención */}
        <div className="lg:col-span-2 lg:border-l lg:border-white/[0.08] lg:pl-10">
          <h2 className="font-heading text-[10px] font-semibold uppercase tracking-[1.2px] text-indigo-300">
            Requiere atención
          </h2>

          {alerts === null ? (
            <p className="mt-4 text-xs text-slate-400">
              Señales no disponibles: falló la carga de inteligencia operativa.
            </p>
          ) : alerts.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">
              Sin señales críticas para el periodo actual.
            </p>
          ) : (
            <ul className="mt-2 divide-y divide-white/[0.07]">
              {alerts.map((alert) => {
                const severity = severityMeta[alert.severity];
                const row = (
                  <div className="flex items-start gap-3 py-2.5">
                    <span
                      className={`mt-[3px] h-2 w-2 flex-shrink-0 rounded-full ${severity.dot}`}
                      aria-hidden="true"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-[10px] font-semibold uppercase tracking-wide text-slate-400">
                        {alert.label}
                        <span className={`ml-1.5 ${severity.text}`}>· {severity.label}</span>
                      </p>
                      <p className="truncate text-xs font-medium text-white" title={alert.entity}>
                        {alert.entity}
                      </p>
                      <p className="text-[10px] text-slate-400">{alert.reason}</p>
                    </div>
                    {alert.href && (
                      <span className="mt-0.5 whitespace-nowrap text-[10px] font-medium text-indigo-300 transition-colors duration-150 group-hover:text-indigo-200">
                        Ver →
                      </span>
                    )}
                  </div>
                );
                return (
                  <li key={alert.key}>
                    {alert.href ? (
                      <Link
                        href={alert.href}
                        aria-label={`Severidad ${severity.label} — ${alert.label}: ${alert.entity} (${alert.reason})`}
                        className="group block rounded transition-colors duration-150 hover:bg-white/[0.04] focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-indigo-300"
                      >
                        {row}
                      </Link>
                    ) : (
                      <div>{row}</div>
                    )}
                  </li>
                );
              })}
            </ul>
          )}
        </div>

      </div>
    </section>
  );
}
