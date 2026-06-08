import {
  buildMaintenanceActivityFilter,
  classifyMaintenanceActivity,
} from '@/server/domain/maintenance';
import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';
import { loadCedisLocations, normalizeGeoLabel } from '@/server/domain/geo';
import { prisma } from '@/server/prisma/client';
import { toIsoDate } from '@/shared/utils/date';

export type { MaintenanceTypeFilter, ServiceFilter };

export interface MapCedisItem {
  cedis: string;
  slug: string;
  state: string;
  municipality: string;
  lat: number;
  lng: number;
  needsReview: boolean;
  totalVisits: number;
  maintenanceVisits: number;
  installationVisits: number;
  preventiveVisits: number;
  correctiveVisits: number;
  otherMaintenanceVisits: number;
  lastActivityDate: string | null;
}

export interface MapDashboardResult {
  items: MapCedisItem[];
  year: number;
  availableYears: number[];
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
  totalCedisWithCoords: number;
  cedisNeedsReview: number;
  totalVisits: number;
}

interface MapDashboardParams {
  year?: number;
  service?: ServiceFilter;
  maintenanceType?: MaintenanceTypeFilter;
}

export async function getMapDashboard(
  params: MapDashboardParams = {},
): Promise<MapDashboardResult> {
  const service = params.service ?? 'both';
  const maintenanceType = params.maintenanceType ?? 'all';

  const locations = loadCedisLocations();
  const activeLocations = locations.filter((location) => location.active);

  const [maintYears, instYears] = await Promise.all([
    prisma.maintenance.groupBy({ by: ['anio'], orderBy: { anio: 'desc' } }),
    prisma.installation.groupBy({ by: ['anio'], orderBy: { anio: 'desc' } }),
  ]);

  const allYears = [
    ...new Set([...maintYears.map((row) => row.anio), ...instYears.map((row) => row.anio)]),
  ].sort((a, b) => b - a);

  const year = params.year ?? allYears[0] ?? new Date().getFullYear();
  const actividadFilter = buildMaintenanceActivityFilter(maintenanceType);
  const shouldFetchMaint = service !== 'installation';
  const shouldFetchInst = service !== 'maintenance';

  type MaintRow = { cedis: string; fecha: Date; actividad: string };
  type InstRow = { cedis: string; fecha: Date };

  const [maintRecords, instRecords] = await Promise.all([
    shouldFetchMaint
      ? prisma.maintenance.findMany({
          select: { cedis: true, fecha: true, actividad: true },
          where: { anio: year, ...actividadFilter },
        })
      : Promise.resolve([] as MaintRow[]),
    shouldFetchInst
      ? prisma.installation.findMany({
          select: { cedis: true, fecha: true },
          where: { anio: year },
        })
      : Promise.resolve([] as InstRow[]),
  ]);

  type CedisMetrics = {
    maintDates: Set<string>;
    preventiveCount: number;
    correctiveCount: number;
    otherMaintCount: number;
    instDates: Set<string>;
    lastDate: string | null;
  };

  const metricsMap = new Map<string, CedisMetrics>();

  function getOrCreate(cedis: string): CedisMetrics {
    if (!metricsMap.has(cedis)) {
      metricsMap.set(cedis, {
        maintDates: new Set(),
        preventiveCount: 0,
        correctiveCount: 0,
        otherMaintCount: 0,
        instDates: new Set(),
        lastDate: null,
      });
    }

    return metricsMap.get(cedis)!;
  }

  for (const row of maintRecords) {
    const dateStr = toIsoDate(row.fecha);
    const metrics = getOrCreate(row.cedis);

    metrics.maintDates.add(dateStr);

    const type = classifyMaintenanceActivity(row.actividad);
    if (type === 'preventive') metrics.preventiveCount += 1;
    else if (type === 'corrective') metrics.correctiveCount += 1;
    else metrics.otherMaintCount += 1;

    if (!metrics.lastDate || dateStr > metrics.lastDate) {
      metrics.lastDate = dateStr;
    }
  }

  for (const row of instRecords) {
    const dateStr = toIsoDate(row.fecha);
    const metrics = getOrCreate(row.cedis);

    metrics.instDates.add(dateStr);

    if (!metrics.lastDate || dateStr > metrics.lastDate) {
      metrics.lastDate = dateStr;
    }
  }

  const normalizedMetrics = new Map<string, CedisMetrics>();
  for (const [cedis, metrics] of metricsMap) {
    normalizedMetrics.set(normalizeGeoLabel(cedis), metrics);
  }

  function resolveMetrics(location: (typeof locations)[number]) {
    if (metricsMap.has(location.cedis)) {
      return metricsMap.get(location.cedis);
    }

    const normalizedLocation = normalizeGeoLabel(location.cedis);
    if (normalizedMetrics.has(normalizedLocation)) {
      return normalizedMetrics.get(normalizedLocation);
    }

    for (const alias of location.aliases ?? []) {
      if (metricsMap.has(alias)) {
        return metricsMap.get(alias);
      }

      const normalizedAlias = normalizeGeoLabel(alias);
      if (normalizedMetrics.has(normalizedAlias)) {
        return normalizedMetrics.get(normalizedAlias);
      }
    }

    return undefined;
  }

  const items = activeLocations.map<MapCedisItem>((location) => {
    const metrics = resolveMetrics(location);

    if (!metrics) {
      return {
        cedis: location.cedis,
        slug: location.slug,
        state: location.state ?? '',
        municipality: location.municipality ?? '',
        lat: location.lat,
        lng: location.lng,
        needsReview: location.needsReview ?? false,
        totalVisits: 0,
        maintenanceVisits: 0,
        installationVisits: 0,
        preventiveVisits: 0,
        correctiveVisits: 0,
        otherMaintenanceVisits: 0,
        lastActivityDate: null,
      };
    }

    const uniqueVisitDates = new Set([
      ...metrics.maintDates,
      ...metrics.instDates,
    ]);

    const preventiveVisits = metrics.preventiveCount;
    const correctiveVisits = metrics.correctiveCount;
    const otherMaintenanceVisits = metrics.otherMaintCount;

    return {
      cedis: location.cedis,
      slug: location.slug,
      state: location.state ?? '',
      municipality: location.municipality ?? '',
      lat: location.lat,
      lng: location.lng,
      needsReview: location.needsReview ?? false,
      totalVisits: uniqueVisitDates.size,
      maintenanceVisits:
        preventiveVisits + correctiveVisits + otherMaintenanceVisits,
      installationVisits: metrics.instDates.size,
      preventiveVisits,
      correctiveVisits,
      otherMaintenanceVisits,
      lastActivityDate: metrics.lastDate,
    };
  });

  items.sort((a, b) => b.totalVisits - a.totalVisits);

  return {
    items,
    year,
    availableYears: allYears,
    service,
    maintenanceType,
    totalCedisWithCoords: activeLocations.length,
    cedisNeedsReview: activeLocations.filter((location) => location.needsReview)
      .length,
    totalVisits: items.reduce((sum, item) => sum + item.totalVisits, 0),
  };
}
