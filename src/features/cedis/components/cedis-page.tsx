import { YearToggle } from '@/components/YearToggle';
import { PageHeader } from '@/shared/components/page-header';
import {
  getCedisDashboard,
  getCedisMonthlyGrowth,
  getCedisMonthlySeries,
  getCedisRecentRecords,
  getCedisScore,
  type CedisGrowthRow,
  type CedisMonthlyRow,
  type CedisRecentRecords,
  type CedisScoreResult,
} from '@/server/cedis/queries';
import {
  resolveMaintenanceTypeFilter,
  resolveServiceFilter,
} from '@/server/domain/maintenance';
import { loadCedisLocations, normalizeGeoLabel } from '@/server/domain/geo';
import { parseDateOnlyParam } from '@/shared/utils/date';
import { resolveOperationalYear } from '@/shared/utils/year';

import { CedisCardsGrid } from './cedis-cards-grid';
import { CedisDetailPanel } from './cedis-detail-panel';
import { CedisFilters } from './cedis-filters';
import { CedisKpiGrid } from './cedis-kpi-grid';
import { CedisMonthlySeriesTable } from './cedis-monthly-series-table';
import { CedisRankings } from './cedis-rankings';
import {
  buildCedisKpis,
  buildCedisRankings,
  getMaintenanceTypeLabel,
  getServiceLabel,
} from '../utils/cedis-helpers';

interface CedisPageProps {
  searchParams: Promise<{
    year?: string;
    service?: string;
    cedis?: string;
    maintenanceType?: string;
    desde?: string;
    hasta?: string;
  }>;
}

export async function CedisPage({ searchParams }: CedisPageProps) {
  const {
    year: rawYear,
    service: rawService,
    cedis: rawCedis,
    maintenanceType: rawMaintenanceType,
    desde: rawDesde,
    hasta: rawHasta,
  } = await searchParams;

  const year = resolveOperationalYear(rawYear);
  const service = resolveServiceFilter(rawService);
  const maintenanceType = resolveMaintenanceTypeFilter(rawMaintenanceType);
  const cedis = rawCedis?.trim() || undefined;
  const desde = parseDateOnlyParam(rawDesde);
  const hasta = parseDateOnlyParam(rawHasta);

  let data;
  let monthlySeries: CedisMonthlyRow[] = [];
  let growthData: CedisGrowthRow[] = [];
  let scoreData: CedisScoreResult | null = null;
  let recentRecords: CedisRecentRecords = { maintenances: [], installations: [] };

  try {
    const [dashboardData, monthlyData, growthResult, scoreResult, recentResult] = await Promise.all([
      getCedisDashboard({ year, service, cedis, maintenanceType, desde, hasta }),
      cedis ? getCedisMonthlySeries(cedis, year) : Promise.resolve([]),
      !cedis ? getCedisMonthlyGrowth(year, service, maintenanceType) : Promise.resolve([]),
      cedis ? getCedisScore(cedis, year) : Promise.resolve(null),
      cedis ? getCedisRecentRecords(cedis, year) : Promise.resolve({ maintenances: [], installations: [] }),
    ]);

    data = dashboardData;
    monthlySeries = monthlyData;
    growthData = growthResult;
    scoreData = scoreResult;
    recentRecords = recentResult;
  } catch {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
        <PageHeader title="Dashboard por CEDIS" subtitle="Resumen operativo" />
        <div className="min-h-0 flex-1 overflow-auto p-6 lg:p-8">
          <p className="text-sm text-red-500">Error al cargar datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const filtersActive =
    !!rawYear ||
    (!!rawService && rawService !== 'both') ||
    !!rawCedis ||
    (!!rawMaintenanceType && rawMaintenanceType !== 'all') ||
    !!desde ||
    !!hasta;

  const geoData = cedis
    ? (loadCedisLocations().find(
        (l) => normalizeGeoLabel(l.cedis) === normalizeGeoLabel(cedis),
      ) ?? null)
    : null;

  const serviceLabel = getServiceLabel(service);
  const maintenanceTypeLabel = getMaintenanceTypeLabel(maintenanceType);
  const rankings = buildCedisRankings(data, growthData, service, maintenanceType);
  const kpis = buildCedisKpis(data, service, maintenanceType);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Dashboard por CEDIS"
        subtitle={`Resumen operativo · ${data.year} · ${serviceLabel}${maintenanceTypeLabel}${cedis ? ` · ${cedis}` : ''}`}
        actions={
          <YearToggle
            currentYear={data.year}
            basePath="/cedis"
            otherParams={{
              ...(service !== 'both' ? { service } : {}),
              ...(cedis ? { cedis } : {}),
              ...(maintenanceType !== 'all' ? { maintenanceType } : {}),
              ...(desde ? { desde } : {}),
              ...(hasta ? { hasta } : {}),
            }}
          />
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-screen-2xl p-6 lg:p-8">

        <CedisFilters
          year={data.year}
          service={service}
          maintenanceType={maintenanceType}
          cedis={cedis}
          desde={desde}
          hasta={hasta}
          availableYears={data.availableYears}
          availableCedis={data.availableCedis}
          filtersActive={filtersActive}
        />

        <CedisKpiGrid items={kpis} />

        {!cedis && data.cards.length > 0 && (
          <CedisRankings
            year={data.year}
            serviceLabel={serviceLabel}
            rankVolume={rankings.rankVolume}
            rankGrowth={rankings.rankGrowth}
            rankCorrectivos={rankings.rankCorrectivos}
            maxVolume={rankings.maxVolume}
            maxGrowth={rankings.maxGrowth}
            maxCorrectivo={rankings.maxCorrectivo}
          />
        )}

        {/* ── Detail panel (single-CEDIS mode) ── */}
        {cedis && data.cards.length > 0 && (
          <CedisDetailPanel
            card={data.cards[0]}
            scoreData={scoreData}
            recentRecords={recentRecords}
            geoData={geoData}
            year={data.year}
          />
        )}

        {data.cards.length > 0 && !cedis && (
          <div className="mb-3 flex items-center justify-between px-0.5">
            <p className="text-sm font-semibold text-gray-700">
              {data.activeCedisCount} CEDIS con operaciones
            </p>
            <p className="text-xs font-semibold uppercase tracking-wider text-gray-400">
              Mayor a menor volumen
            </p>
          </div>
        )}

        {data.cards.length === 0 ? (
          <div className="rounded-xl border border-gray-200 bg-white p-16 text-center shadow-sm">
            <p className="text-sm text-gray-400">
              {cedis
                ? `Sin operaciones para "${cedis}" en ${data.year}.`
                : `Sin operaciones registradas para ${data.year}.`}
            </p>
          </div>
        ) : (
          <CedisCardsGrid
            cards={data.cards}
            service={service}
            maintenanceType={maintenanceType}
          />
        )}

        {cedis && monthlySeries.length > 0 && (
          <CedisMonthlySeriesTable cedis={cedis} year={year} rows={monthlySeries} />
        )}

        </div>
      </div>
    </div>
  );
}
