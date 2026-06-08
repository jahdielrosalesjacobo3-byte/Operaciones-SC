import { countUniqueVisitPairs } from '@/server/analytics/visits';
import { buildMaintenanceActivityFilter } from '@/server/domain/maintenance';
import { prisma } from '@/server/prisma/client';
import { toIsoDate } from '@/shared/utils/date';
import { getOperationalYearRange } from '@/shared/utils/year';

export interface Stats {
  maintenanceCount: number;
  maintenanceCorrectiveCount: number;
  maintenancePreventiveCount: number;
  installationCount: number;
  maintenanceThisYear: number;
  installationsThisYear: number;
  lastImportDate: string;
  totalPlacas: number;
  activeCedisCount: number;
  uniqueVisitsThisYear: number;
  currentYear: number;
}

export interface PaginatedResult<T> {
  records: T[];
  total: number;
  page: number;
  limit: number;
}

export interface MaintenanceRecord {
  id: string;
  fecha: string;
  placa: string;
  equipo: string;
  estado: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export async function getStats(year?: number): Promise<Stats> {
  const currentYear = year ?? new Date().getFullYear();

  const [
    maintenanceCount,
    maintenanceCorrectiveCount,
    maintenancePreventiveCount,
    installationCount,
    maintenanceThisYear,
    installationsThisYear,
    lastMaintenance,
    uniquePlacas,
    maintCedisThisYear,
    instCedisThisYear,
    maintUniquePairs,
    instUniquePairs,
  ] = await Promise.all([
    prisma.maintenance.count(),
    prisma.maintenance.count({ where: buildMaintenanceActivityFilter('corrective') }),
    prisma.maintenance.count({ where: buildMaintenanceActivityFilter('preventive') }),
    prisma.installation.count(),
    prisma.maintenance.count({ where: { anio: currentYear } }),
    prisma.installation.count({ where: { anio: currentYear } }),
    prisma.maintenance.findFirst({ orderBy: { fecha: 'desc' }, select: { fecha: true } }),
    prisma.maintenance.groupBy({ by: ['placa'] }),
    // CEDIS with any activity this year
    prisma.maintenance.groupBy({ by: ['cedis'], where: { anio: currentYear } }),
    prisma.installation.groupBy({ by: ['cedis'], where: { anio: currentYear } }),
    // Unique (cedis, fecha) pairs this year — for unique visit count
    prisma.maintenance.groupBy({ by: ['cedis', 'fecha'], where: { anio: currentYear } }),
    prisma.installation.groupBy({ by: ['cedis', 'fecha'], where: { anio: currentYear } }),
  ]);

  // Active CEDIS: union of cedis names with activity this year
  const activeCedisSet = new Set<string>([
    ...(maintCedisThisYear as { cedis: string }[]).map((r) => r.cedis),
    ...(instCedisThisYear as { cedis: string }[]).map((r) => r.cedis),
  ]);

  const uniqueVisitsThisYear = countUniqueVisitPairs([
    ...(maintUniquePairs as { cedis: string; fecha: Date }[]),
    ...(instUniquePairs as { cedis: string; fecha: Date }[]),
  ]);

  return {
    maintenanceCount,
    maintenanceCorrectiveCount,
    maintenancePreventiveCount,
    installationCount,
    maintenanceThisYear,
    installationsThisYear,
    lastImportDate: lastMaintenance?.fecha
      ? toIsoDate(lastMaintenance.fecha)
      : 'Sin datos',
    totalPlacas: uniquePlacas.length,
    activeCedisCount: activeCedisSet.size,
    uniqueVisitsThisYear,
    currentYear,
  };
}

export interface MonthlyTrendRow {
  year: number;
  mes: number;
  mesNombre: string;
  maintenances: number;
  installations: number;
  total: number;
}

export async function getMonthlyTrend(years: number[] = getOperationalYearRange()): Promise<MonthlyTrendRow[]> {
  const [maintGroups, instGroups] = await Promise.all([
    prisma.maintenance.groupBy({
      by: ['anio', 'mes', 'mesNombre'],
      where: { anio: { in: years } },
      _count: { id: true },
      orderBy: [{ anio: 'asc' }, { mes: 'asc' }],
    }),
    prisma.installation.groupBy({
      by: ['anio', 'mes', 'mesNombre'],
      where: { anio: { in: years } },
      _count: { id: true },
      orderBy: [{ anio: 'asc' }, { mes: 'asc' }],
    }),
  ]);

  const map = new Map<string, MonthlyTrendRow>();

  for (const row of maintGroups) {
    const key = `${row.anio}-${String(row.mes).padStart(2, '0')}`;
    const existing = map.get(key);
    if (existing) {
      existing.maintenances += row._count.id;
      existing.total += row._count.id;
    } else {
      map.set(key, { year: row.anio, mes: row.mes, mesNombre: row.mesNombre, maintenances: row._count.id, installations: 0, total: row._count.id });
    }
  }

  for (const row of instGroups) {
    const key = `${row.anio}-${String(row.mes).padStart(2, '0')}`;
    const existing = map.get(key);
    if (existing) {
      existing.installations += row._count.id;
      existing.total += row._count.id;
    } else {
      map.set(key, { year: row.anio, mes: row.mes, mesNombre: row.mesNombre, maintenances: 0, installations: row._count.id, total: row._count.id });
    }
  }

  return [...map.values()].sort((a, b) => a.year !== b.year ? a.year - b.year : a.mes - b.mes);
}

export interface CedisPerformanceRow {
  cedis: string;
  services: number;
  visits: number;
  servicesPerVisit: number;
}

export interface ServiceVisitPerformance {
  totalServices: number;
  uniqueVisits: number;
  servicesPerVisit: number;
  topCedis: CedisPerformanceRow[];
  bottomCedis: CedisPerformanceRow[];
}

export async function getServiceVisitPerformance(year: number): Promise<ServiceVisitPerformance> {
  const [
    maintCount,
    instCount,
    maintUniquePairs,
    instUniquePairs,
    maintCedisCount,
    instCedisCount,
  ] = await Promise.all([
    prisma.maintenance.count({ where: { anio: year } }),
    prisma.installation.count({ where: { anio: year } }),
    prisma.maintenance.groupBy({ by: ['cedis', 'fecha'], where: { anio: year } }),
    prisma.installation.groupBy({ by: ['cedis', 'fecha'], where: { anio: year } }),
    prisma.maintenance.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
    prisma.installation.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
  ]);

  const totalServices = maintCount + instCount;

  const uniqueVisits = countUniqueVisitPairs([
    ...(maintUniquePairs as { cedis: string; fecha: Date }[]),
    ...(instUniquePairs as { cedis: string; fecha: Date }[]),
  ]);
  const servicesPerVisit = uniqueVisits > 0 ? totalServices / uniqueVisits : 0;

  const cedisServicesMap = new Map<string, number>();
  for (const r of maintCedisCount as { cedis: string; _count: { id: number } }[]) {
    cedisServicesMap.set(r.cedis, (cedisServicesMap.get(r.cedis) ?? 0) + r._count.id);
  }
  for (const r of instCedisCount as { cedis: string; _count: { id: number } }[]) {
    cedisServicesMap.set(r.cedis, (cedisServicesMap.get(r.cedis) ?? 0) + r._count.id);
  }

  const cedisVisitsMap = new Map<string, Set<string>>();
  for (const r of maintUniquePairs as { cedis: string; fecha: Date }[]) {
    const d = toIsoDate(r.fecha);
    if (!cedisVisitsMap.has(r.cedis)) cedisVisitsMap.set(r.cedis, new Set());
    cedisVisitsMap.get(r.cedis)!.add(d);
  }
  for (const r of instUniquePairs as { cedis: string; fecha: Date }[]) {
    const d = toIsoDate(r.fecha);
    if (!cedisVisitsMap.has(r.cedis)) cedisVisitsMap.set(r.cedis, new Set());
    cedisVisitsMap.get(r.cedis)!.add(d);
  }

  const MIN_VISITS = 3;
  const cedisRows: CedisPerformanceRow[] = [];
  for (const [cedis, services] of cedisServicesMap) {
    const visits = cedisVisitsMap.get(cedis)?.size ?? 0;
    if (visits < MIN_VISITS) continue;
    cedisRows.push({ cedis, services, visits, servicesPerVisit: services / visits });
  }

  const topCedis = [...cedisRows].sort((a, b) => b.servicesPerVisit - a.servicesPerVisit).slice(0, 5);
  const bottomCedis = [...cedisRows].sort((a, b) => a.servicesPerVisit - b.servicesPerVisit).slice(0, 5);

  return { totalServices, uniqueVisits, servicesPerVisit, topCedis, bottomCedis };
}

export async function getPaginatedMaintenance(
  options: PaginationOptions,
): Promise<PaginatedResult<MaintenanceRecord>> {
  return {
    records: [],
    total: 0,
    page: options.page,
    limit: options.limit,
  };
}
