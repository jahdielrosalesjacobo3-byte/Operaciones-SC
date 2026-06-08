import { YearToggle } from '@/components/YearToggle';
import {
  getCriticalCedis,
  getFixedTechnicianRecommendations,
  getOperationalOverview,
  getTechnicianLoad,
  getVehicleIncidents,
} from '@/server/analytics/operational-intelligence';
import { getCarriersOverview } from '@/server/carriers/queries';
import { getRouteDashboard } from '@/server/routes/queries';
import { getValidacionKpis } from '@/server/validation/queries';
import {
  getMonthlyTrend,
  getServiceVisitPerformance,
  getStats,
  type MonthlyTrendRow,
  type ServiceVisitPerformance,
} from '@/server/stats';
import { formatInteger } from '@/shared/utils/number';
import {
  getCurrentOperationalYear,
  getLastCompleteMonth,
  resolveOperationalYear,
} from '@/shared/utils/year';

import { FormBanner } from '@/shared/components/form-banner';
import { PageHeader } from '@/shared/components/page-header';

import { buildAttentionAlerts, DashboardCommandBlock } from './dashboard-command-block';
import { DashboardExecutiveSummarySection } from './dashboard-executive-summary';
import { DashboardIntelligenceSection } from './dashboard-intelligence';
import { DashboardKpiBand, type KpiBandItem } from './dashboard-kpi-band';
import { DashboardModulesDirectory } from './dashboard-modules-directory';
import { DashboardPerformanceSection } from './dashboard-performance-section';
import { DashboardTrendTable } from './dashboard-trend-table';
import {
  buildExecutiveSummary,
  buildTrendMonths,
  getMaxTrendTotal,
  hasPerformanceData,
} from '../utils/dashboard-helpers';

interface DashboardPageProps {
  searchParams: Promise<{ year?: string }>;
}

// ── Dashboard page ────────────────────────────────────────────────────────────

export async function DashboardPage({ searchParams }: DashboardPageProps) {
  const { year: rawYear } = await searchParams;
  const selectedYear = resolveOperationalYear(rawYear);
  const currYear = getCurrentOperationalYear();
  const prevYear = currYear - 1;

  // Cada query degrada por sección: un fallo aislado no debe tirar el dashboard
  // completo. Solo los indicadores generales (getStats) son irrecuperables.
  const failedSections: string[] = [];
  function settle<T>(result: PromiseSettledResult<T>, label: string): T | null {
    if (result.status === 'fulfilled') return result.value;
    console.error(`[dashboard] Error al cargar ${label}:`, result.reason);
    failedSections.push(label);
    return null;
  }

  const [statsResult, routeResult, trendResult, performanceResult, carriersResult, validationResult, overviewResult, criticalResult, techResult, vehicleResult, recResult] =
    await Promise.allSettled([
      getStats(selectedYear),
      getRouteDashboard({ year: selectedYear }),
      getMonthlyTrend([prevYear, currYear]),
      getServiceVisitPerformance(selectedYear),
      getCarriersOverview(),
      getValidacionKpis({}),
      getOperationalOverview(selectedYear),
      getCriticalCedis(selectedYear),
      getTechnicianLoad(),
      getVehicleIncidents(selectedYear),
      getFixedTechnicianRecommendations(selectedYear),
    ] as const);

  const stats = settle(statsResult, 'indicadores generales');
  const routeSummary = settle(routeResult, 'rutas')?.summary ?? null;
  const trend: MonthlyTrendRow[] = settle(trendResult, 'tendencia mensual') ?? [];
  const performance: ServiceVisitPerformance | null = settle(performanceResult, 'rendimiento');
  const carriersOverview = settle(carriersResult, 'carriers');
  const validationTotal = settle(validationResult, 'validaciones')?.total ?? null;

  const overview = settle(overviewResult, 'inteligencia operativa');
  const criticalCedis = settle(criticalResult, 'ranking de CEDIS') ?? [];
  const technicianLoad = settle(techResult, 'carga por técnico') ?? [];
  const vehicleIncidents = settle(vehicleResult, 'vehículos con correctivos') ?? [];
  const recommendations = settle(recResult, 'recomendaciones de técnico fijo') ?? [];
  const intelligence = overview
    ? { overview, criticalCedis, technicianLoad, vehicleIncidents, recommendations }
    : null;

  // Sin indicadores generales no hay dashboard: delegar al error boundary de la
  // ruta (src/app/dashboard/error.tsx), que ofrece reintento.
  if (!stats) {
    throw new Error('No se pudieron cargar los indicadores generales del dashboard');
  }

  const retryHref = rawYear ? `/dashboard?year=${selectedYear}` : '/dashboard';

  const year = stats.currentYear;
  const executiveSummary = buildExecutiveSummary(trend, prevYear, currYear, getLastCompleteMonth());
  const trendMonths = buildTrendMonths(trend, prevYear, currYear, executiveSummary.comparableMonth);
  const maxTrend = getMaxTrendTotal(trend);

  // Señales para la zona de mando; null cuando la inteligencia degradó.
  const attentionAlerts = overview
    ? buildAttentionAlerts({ overview, criticalCedis, vehicleIncidents, recommendations, year })
    : null;

  // Indicadores secundarios de la cinta abierta. Los protagonistas (año en
  // curso, variación) y la línea de servicio viven en la zona de mando.
  const bandItems: KpiBandItem[] = [
    {
      label: 'Mantenimientos Correctivos',
      value: formatInteger(stats.maintenanceCorrectiveCount),
      sub: `Histórico · ${prevYear}–${currYear}`,
      href: `/mantenimientos?year=${year}&tipo=correctivo`,
    },
    {
      label: 'Mantenimientos Preventivos',
      value: formatInteger(stats.maintenancePreventiveCount),
      sub: `Histórico · ${prevYear}–${currYear}`,
      href: `/mantenimientos?year=${year}&tipo=preventivo`,
      tone: 'violet',
    },
    {
      label: 'Total Instalaciones',
      value: formatInteger(stats.installationCount),
      sub: `Histórico · ${prevYear}–${currYear}`,
      href: `/instalaciones?year=${year}`,
      tone: 'blue',
    },
    ...(carriersOverview ? [
      {
        label: 'Unidades carrier',
        value: formatInteger(carriersOverview.totalUnits),
        sub: 'Total registradas',
        href: '/carriers',
      },
      {
        label: 'Pendientes activar',
        value: formatInteger(carriersOverview.unitsWithSpecialValues),
        sub: 'Credenciales sin asignar',
        href: '/carriers?activation=pending',
        tone: 'amber',
      } as KpiBandItem,
    ] : []),
    ...(validationTotal !== null ? [
      {
        label: 'Validaciones',
        value: formatInteger(validationTotal),
        sub: 'Registros totales',
        href: '/validacion?section=historial',
      },
    ] : []),
  ];

  const subtitle = (
    <>
      {currYear} vs {prevYear}
      {executiveSummary.comparableMonthName ? (
        <> · <span className="capitalize">YTD {executiveSummary.comparableMonthName}</span></>
      ) : null}
    </>
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Dashboard"
        subtitle={subtitle}
        actions={<YearToggle currentYear={year} basePath="/dashboard" />}
      />
      <div className="min-h-0 flex-1 overflow-auto">

        {/* 1 — Zona de mando: protagonistas + línea de servicio + señales */}
        <DashboardCommandBlock
          year={year}
          prevYear={prevYear}
          maintenancesThisYear={stats.maintenanceThisYear}
          installationsThisYear={stats.installationsThisYear}
          deltaPctYtd={executiveSummary.deltaPctYtd}
          comparableMonthName={executiveSummary.comparableMonthName}
          kmEstimados={routeSummary?.totalDistanceKm ?? null}
          horasEstimadas={routeSummary?.totalEstimatedHours ?? null}
          visitasUnicas={stats.uniqueVisitsThisYear}
          cedisActivos={stats.activeCedisCount}
          lastImportDate={stats.lastImportDate}
          alerts={attentionAlerts}
        />

        <div className="mx-auto max-w-screen-2xl p-6 lg:p-8">

          {/* 0 — Aviso de carga parcial (secciones que fallaron) */}
          {failedSections.length > 0 && (
            <FormBanner type="warning" className="mb-5">
              <span className="font-semibold">Carga parcial.</span>{' '}
              No se pudo obtener: {failedSections.join(', ')}. El resto de los datos está actualizado.{' '}
              <a
                href={retryHref}
                className="font-semibold underline underline-offset-2 hover:text-amber-900 rounded focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
              >
                Recargar dashboard
              </a>
            </FormBanner>
          )}

          {/* 2 — Cinta de indicadores secundarios (abierta, sin cards) */}
          <DashboardKpiBand items={bandItems} />

          {/* 3 — Intelligence (rankings y recomendaciones; las señales viven en el mando) */}
          {intelligence && (
            <DashboardIntelligenceSection
              overview={intelligence.overview}
              criticalCedis={intelligence.criticalCedis}
              technicianLoad={intelligence.technicianLoad}
              vehicleIncidents={intelligence.vehicleIncidents}
              recommendations={intelligence.recommendations}
              year={year}
            />
          )}

          {/* 4 — Rendimiento */}
          {hasPerformanceData(performance) && (
            <DashboardPerformanceSection performance={performance} year={selectedYear} />
          )}

          {/* 5 — Tendencia mensual */}
          <div className="mt-12">
            <DashboardTrendTable rows={trendMonths} maxTrend={maxTrend} prevYear={prevYear} currYear={currYear} />
          </div>

          {/* 6 — Resumen ejecutivo YTD (análisis profundo, no requiere acción inmediata) */}
          <DashboardExecutiveSummarySection summary={executiveSummary} />

          {/* 7 — Directorio de módulos (navegación curada, al final) */}
          <DashboardModulesDirectory year={year} />

        </div>
      </div>
    </div>
  );
}
