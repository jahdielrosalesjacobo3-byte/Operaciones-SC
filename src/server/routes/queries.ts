import { buildMaintenanceActivityFilter } from '@/server/domain/maintenance';
import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';
import { loadCedisLocations, normalizeGeoLabel } from '@/server/domain/geo';
import { prisma } from '@/server/prisma/client';
import { toIsoDate } from '@/shared/utils/date';

export type { MaintenanceTypeFilter, ServiceFilter };

interface RouteStop {
  lat: number;
  lng: number;
  name: string;
}

export interface DayRoute {
  date: string;
  cedisCount: number;
  cedisRoute: string[];
  distanceKm: number;
  estimatedHours: number;
}

export interface RouteSummary {
  totalDays: number;
  totalVisits: number;
  totalDistanceKm: number;
  totalEstimatedHours: number;
  averageDistancePerDayKm: number;
  averageHoursPerDay: number;
}

export interface MonthSummary {
  month: number;
  monthName: string;
  routeDays: number;
  visits: number;
  distanceKm: number;
  estimatedHours: number;
}

export interface CedisRankingItem {
  cedis: string;
  visitDays: number;
  appearanceCount: number;
  estimatedShareKm: number;
  lastVisitDate: string | null;
}

export interface RouteDashboardResult {
  routes: DayRoute[];
  summary: RouteSummary;
  monthlySummary: MonthSummary[];
  cedisRanking: CedisRankingItem[];
  skippedCedis: string[];
  year: number;
  availableYears: number[];
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
}

interface RouteDashboardParams {
  year?: number;
  service?: ServiceFilter;
  maintenanceType?: MaintenanceTypeFilter;
}

function haversineKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number {
  const earthRadiusKm = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;

  return earthRadiusKm * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function buildRoute(
  base: { lat: number; lng: number },
  stops: RouteStop[],
): { order: string[]; roadKm: number } {
  if (stops.length === 0) {
    return { order: [], roadKm: 0 };
  }

  const remaining = [...stops];
  const visited: string[] = [];
  let current = base;
  let totalHaversine = 0;

  while (remaining.length > 0) {
    let bestIndex = 0;
    let bestDistance = haversineKm(
      current.lat,
      current.lng,
      remaining[0].lat,
      remaining[0].lng,
    );

    for (let index = 1; index < remaining.length; index += 1) {
      const distance = haversineKm(
        current.lat,
        current.lng,
        remaining[index].lat,
        remaining[index].lng,
      );

      if (distance < bestDistance) {
        bestDistance = distance;
        bestIndex = index;
      }
    }

    const next = remaining.splice(bestIndex, 1)[0];
    visited.push(next.name);
    totalHaversine += bestDistance;
    current = next;
  }

  totalHaversine += haversineKm(
    current.lat,
    current.lng,
    base.lat,
    base.lng,
  );

  return {
    order: visited,
    roadKm: Math.round(totalHaversine * 1.3 * 10) / 10,
  };
}

export async function getRouteDashboard(
  params: RouteDashboardParams = {},
): Promise<RouteDashboardResult> {
  const service = params.service ?? 'both';
  const maintenanceType = params.maintenanceType ?? 'all';
  const locations = loadCedisLocations();
  const base = locations.find((location) => location.type === 'base');

  if (!base) {
    throw new Error('No base location (type: "base") found in cedis-locations.json');
  }

  const coordMap = new Map<string, { lat: number; lng: number }>();
  for (const location of locations) {
    if (!location.active || location.type === 'base') {
      continue;
    }

    const coords = { lat: location.lat, lng: location.lng };
    coordMap.set(location.cedis, coords);
    coordMap.set(normalizeGeoLabel(location.cedis), coords);

    for (const alias of location.aliases ?? []) {
      coordMap.set(alias, coords);
      coordMap.set(normalizeGeoLabel(alias), coords);
    }
  }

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

  type Row = { cedis: string; fecha: Date };

  const [maintRows, instRows] = await Promise.all([
    shouldFetchMaint
      ? prisma.maintenance.findMany({
          select: { cedis: true, fecha: true },
          where: { anio: year, ...actividadFilter },
        })
      : Promise.resolve([] as Row[]),
    shouldFetchInst
      ? prisma.installation.findMany({
          select: { cedis: true, fecha: true },
          where: { anio: year },
        })
      : Promise.resolve([] as Row[]),
  ]);

  const dateMap = new Map<string, Set<string>>();
  for (const row of [...maintRows, ...instRows]) {
    const dateStr = toIsoDate(row.fecha);
    if (!dateMap.has(dateStr)) {
      dateMap.set(dateStr, new Set());
    }

    dateMap.get(dateStr)?.add(row.cedis);
  }

  const skippedSet = new Set<string>();
  const routes: DayRoute[] = [];

  for (const [date, cedisSet] of dateMap) {
    const stops: RouteStop[] = [];

    for (const cedis of cedisSet) {
      const coords =
        coordMap.get(cedis) ?? coordMap.get(normalizeGeoLabel(cedis));
      if (!coords) {
        skippedSet.add(cedis);
        continue;
      }

      stops.push({ name: cedis, lat: coords.lat, lng: coords.lng });
    }

    if (stops.length === 0) {
      continue;
    }

    const { order, roadKm } = buildRoute(base, stops);
    const estimatedHours = Math.round((roadKm / 55) * 10) / 10;

    routes.push({
      date,
      cedisCount: order.length,
      cedisRoute: order,
      distanceKm: roadKm,
      estimatedHours,
    });
  }

  routes.sort((a, b) => a.date.localeCompare(b.date));

  const totalDays = routes.length;
  const totalVisits = routes.reduce((sum, route) => sum + route.cedisCount, 0);
  const totalDistanceKm =
    Math.round(routes.reduce((sum, route) => sum + route.distanceKm, 0) * 10) /
    10;
  const totalEstimatedHours =
    Math.round(
      routes.reduce((sum, route) => sum + route.estimatedHours, 0) * 10,
    ) / 10;

  const monthNames = [
    'enero',
    'febrero',
    'marzo',
    'abril',
    'mayo',
    'junio',
    'julio',
    'agosto',
    'septiembre',
    'octubre',
    'noviembre',
    'diciembre',
  ];

  const monthMap = new Map<number, MonthSummary>();
  for (const route of routes) {
    const month = Number.parseInt(route.date.slice(5, 7), 10);
    const existing = monthMap.get(month);

    if (existing) {
      existing.routeDays += 1;
      existing.visits += route.cedisCount;
      existing.distanceKm =
        Math.round((existing.distanceKm + route.distanceKm) * 10) / 10;
      existing.estimatedHours =
        Math.round((existing.estimatedHours + route.estimatedHours) * 10) / 10;
    } else {
      monthMap.set(month, {
        month,
        monthName: monthNames[month - 1],
        routeDays: 1,
        visits: route.cedisCount,
        distanceKm: route.distanceKm,
        estimatedHours: route.estimatedHours,
      });
    }
  }

  const monthlySummary = [...monthMap.values()].sort(
    (a, b) => a.month - b.month,
  );

  const rankingMap = new Map<string, CedisRankingItem>();
  for (const route of routes) {
    const shareKm = route.cedisCount > 0 ? route.distanceKm / route.cedisCount : 0;

    for (const cedis of route.cedisRoute) {
      const existing = rankingMap.get(cedis);

      if (existing) {
        existing.visitDays += 1;
        existing.appearanceCount += 1;
        existing.estimatedShareKm =
          Math.round((existing.estimatedShareKm + shareKm) * 10) / 10;
        if (!existing.lastVisitDate || route.date > existing.lastVisitDate) {
          existing.lastVisitDate = route.date;
        }
      } else {
        rankingMap.set(cedis, {
          cedis,
          visitDays: 1,
          appearanceCount: 1,
          estimatedShareKm: Math.round(shareKm * 10) / 10,
          lastVisitDate: route.date,
        });
      }
    }
  }

  const cedisRanking = [...rankingMap.values()]
    .sort(
      (a, b) =>
        b.estimatedShareKm - a.estimatedShareKm || b.visitDays - a.visitDays,
    )
    .slice(0, 10);

  return {
    routes,
    summary: {
      totalDays,
      totalVisits,
      totalDistanceKm,
      totalEstimatedHours,
      averageDistancePerDayKm:
        totalDays > 0 ? Math.round((totalDistanceKm / totalDays) * 10) / 10 : 0,
      averageHoursPerDay:
        totalDays > 0 ? Math.round((totalEstimatedHours / totalDays) * 10) / 10 : 0,
    },
    monthlySummary,
    cedisRanking,
    skippedCedis: [...skippedSet].sort(),
    year,
    availableYears: allYears,
    service,
    maintenanceType,
  };
}
