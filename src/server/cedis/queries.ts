import {
  classifyNivel,
  type NivelCriticidad,
} from '@/server/analytics/operational-intelligence';
import { buildUniqueDatesByCedis } from '@/server/analytics/visits';
import {
  buildMaintenanceActivityFilter,
  classifyMaintenanceActivity,
} from '@/server/domain/maintenance';
import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';
import { prisma } from '@/server/prisma/client';
import { buildFechaRangeFilter, toIsoDate } from '@/shared/utils/date';

export type { MaintenanceTypeFilter, ServiceFilter };

export interface CedisCard {
  cedis: string;
  uniqueVisits: number;
  totalServices: number;
  maintenanceCount: number;
  preventiveCount: number;
  correctiveCount: number;
  otherMaintenanceCount: number;
  installationCount: number;
  lastActivityDate: string | null;
}

export interface CedisDashboardResult {
  uniqueVisits: number;
  totalServices: number;
  totalMaintenances: number;
  preventiveMaintenances: number;
  correctiveMaintenances: number;
  otherMaintenances: number;
  totalInstallations: number;
  activeCedisCount: number;
  cards: CedisCard[];
  year: number;
  availableYears: number[];
  availableCedis: string[];
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
}

interface CedisDashboardParams {
  year?: number;
  service?: ServiceFilter;
  cedis?: string;
  maintenanceType?: MaintenanceTypeFilter;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD (inclusivo)
}

export async function getCedisDashboard(
  params: CedisDashboardParams = {},
): Promise<CedisDashboardResult> {
  const service = params.service ?? 'both';
  const maintenanceType = params.maintenanceType ?? 'all';

  const [maintYears, instYears] = await Promise.all([
    prisma.maintenance.groupBy({ by: ['anio'], orderBy: { anio: 'desc' } }),
    prisma.installation.groupBy({ by: ['anio'], orderBy: { anio: 'desc' } }),
  ]);

  const allYears = [
    ...new Set([...maintYears.map((r) => r.anio), ...instYears.map((r) => r.anio)]),
  ].sort((a, b) => b - a);

  const year = params.year ?? allYears[0] ?? new Date().getFullYear();

  const cedisFilter = params.cedis ? { cedis: params.cedis } : {};
  const actividadFilter = buildMaintenanceActivityFilter(maintenanceType);
  const fechaRange = buildFechaRangeFilter(params.desde, params.hasta);
  const fechaFilter = fechaRange ? { fecha: fechaRange } : {};

  const maintBaseWhere = { anio: year, ...cedisFilter, ...actividadFilter, ...fechaFilter };
  const instBaseWhere = { anio: year, ...cedisFilter, ...fechaFilter };

  const shouldFetchMaint = service !== 'installation';
  const shouldFetchInst = service !== 'maintenance';

  type MaintGroupRow = { cedis: string; actividad: string; _count: { id: number } };
  type LastDateRow = { cedis: string; _max: { fecha: Date | null } };
  type InstGroupRow = { cedis: string; _count: { id: number } };
  type CedisOnlyRow = { cedis: string };
  type UniqueDateRow = { cedis: string; fecha: Date };

  const [
    maintGroups,
    maintLastDates,
    instGroups,
    allMaintCedis,
    allInstCedis,
    maintUniqueDates,
    instUniqueDates,
  ] = await Promise.all([
    shouldFetchMaint
      ? prisma.maintenance.groupBy({
          by: ['cedis', 'actividad'],
          where: maintBaseWhere,
          _count: { id: true },
        })
      : Promise.resolve([] as MaintGroupRow[]),
    shouldFetchMaint
      ? prisma.maintenance.groupBy({
          by: ['cedis'],
          where: { anio: year, ...cedisFilter, ...fechaFilter },
          _max: { fecha: true },
        })
      : Promise.resolve([] as LastDateRow[]),
    shouldFetchInst
      ? prisma.installation.groupBy({
          by: ['cedis'],
          where: instBaseWhere,
          _count: { id: true },
        })
      : Promise.resolve([] as InstGroupRow[]),
    prisma.maintenance.groupBy({
      by: ['cedis'],
      where: { anio: year },
      orderBy: { cedis: 'asc' },
    }),
    prisma.installation.groupBy({
      by: ['cedis'],
      where: { anio: year },
      orderBy: { cedis: 'asc' },
    }),
    // Unique (cedis, fecha) pairs for maintenance — used to compute unique visits
    shouldFetchMaint
      ? prisma.maintenance.groupBy({
          by: ['cedis', 'fecha'],
          where: maintBaseWhere,
        })
      : Promise.resolve([] as UniqueDateRow[]),
    // Unique (cedis, fecha) pairs for installation — used to compute unique visits
    shouldFetchInst
      ? prisma.installation.groupBy({
          by: ['cedis', 'fecha'],
          where: instBaseWhere,
        })
      : Promise.resolve([] as UniqueDateRow[]),
  ]);

  // Build a Set of unique dates per CEDIS from both sources (union)
  const uniqueDatesMap = new Map<string, Set<string>>();

  const mergedUniqueDates = buildUniqueDatesByCedis([
    ...(maintUniqueDates as UniqueDateRow[]),
    ...(instUniqueDates as UniqueDateRow[]),
  ]);

  for (const [cedis, dates] of mergedUniqueDates) {
    uniqueDatesMap.set(cedis, dates);
  }

  const lastDateMap = new Map<string, string | null>();
  for (const row of maintLastDates as LastDateRow[]) {
    const d = row._max.fecha;
    lastDateMap.set(row.cedis, d ? toIsoDate(d) : null);
  }

  const cedisMap = new Map<string, CedisCard>();

  for (const row of maintGroups as MaintGroupRow[]) {
    const type = classifyMaintenanceActivity(row.actividad);
    const count = row._count.id;
    const existing = cedisMap.get(row.cedis);
    if (existing) {
      existing.maintenanceCount += count;
      existing.totalServices += count;
      if (type === 'preventive') existing.preventiveCount += count;
      else if (type === 'corrective') existing.correctiveCount += count;
      else existing.otherMaintenanceCount += count;
    } else {
      cedisMap.set(row.cedis, {
        cedis: row.cedis,
        uniqueVisits: 0,
        maintenanceCount: count,
        preventiveCount: type === 'preventive' ? count : 0,
        correctiveCount: type === 'corrective' ? count : 0,
        otherMaintenanceCount: type === 'other' ? count : 0,
        installationCount: 0,
        totalServices: count,
        lastActivityDate: lastDateMap.get(row.cedis) ?? null,
      });
    }
  }

  for (const row of instGroups as InstGroupRow[]) {
    const count = row._count.id;
    const existing = cedisMap.get(row.cedis);
    if (existing) {
      existing.installationCount = count;
      existing.totalServices += count;
    } else {
      cedisMap.set(row.cedis, {
        cedis: row.cedis,
        uniqueVisits: 0,
        maintenanceCount: 0,
        preventiveCount: 0,
        correctiveCount: 0,
        otherMaintenanceCount: 0,
        installationCount: count,
        totalServices: count,
        lastActivityDate: null,
      });
    }
  }

  // Assign unique visits per CEDIS from the deduplicated date sets
  for (const card of cedisMap.values()) {
    card.uniqueVisits = uniqueDatesMap.get(card.cedis)?.size ?? 0;
  }

  const cards = [...cedisMap.values()].sort((a, b) => b.totalServices - a.totalServices);

  const totalMaintenances = cards.reduce((s, c) => s + c.maintenanceCount, 0);
  const preventiveMaintenances = cards.reduce((s, c) => s + c.preventiveCount, 0);
  const correctiveMaintenances = cards.reduce((s, c) => s + c.correctiveCount, 0);
  const otherMaintenances = cards.reduce((s, c) => s + c.otherMaintenanceCount, 0);
  const totalInstallations = cards.reduce((s, c) => s + c.installationCount, 0);
  const totalServices = cards.reduce((s, c) => s + c.totalServices, 0);
  const uniqueVisits = cards.reduce((s, c) => s + c.uniqueVisits, 0);

  const availableCedis = [
    ...new Set([
      ...(allMaintCedis as CedisOnlyRow[]).map((r) => r.cedis),
      ...(allInstCedis as CedisOnlyRow[]).map((r) => r.cedis),
    ]),
  ].sort();

  return {
    uniqueVisits,
    totalServices,
    totalMaintenances,
    preventiveMaintenances,
    correctiveMaintenances,
    otherMaintenances,
    totalInstallations,
    activeCedisCount: cards.length,
    cards,
    year,
    availableYears: allYears,
    availableCedis,
    service,
    maintenanceType,
  };
}

export interface CedisGrowthRow {
  cedis: string;
  lastMes: number;
  lastMesNombre: string;
  growth: number;
  lastMonthTotal: number;
}

export async function getCedisMonthlyGrowth(
  year: number,
  service: ServiceFilter = 'both',
  maintenanceType: MaintenanceTypeFilter = 'all',
): Promise<CedisGrowthRow[]> {
  const actividadFilter = buildMaintenanceActivityFilter(maintenanceType);

  const shouldFetchMaint = service !== 'installation';
  const shouldFetchInst  = service !== 'maintenance';

  type MonthGroupRow = { cedis: string; mes: number; mesNombre: string; _count: { id: number } };

  const [maintMonthly, instMonthly] = await Promise.all([
    shouldFetchMaint
      ? prisma.maintenance.groupBy({
          by: ['cedis', 'mes', 'mesNombre'],
          where: { anio: year, ...actividadFilter },
          _count: { id: true },
        })
      : Promise.resolve([] as MonthGroupRow[]),
    shouldFetchInst
      ? prisma.installation.groupBy({
          by: ['cedis', 'mes', 'mesNombre'],
          where: { anio: year },
          _count: { id: true },
        })
      : Promise.resolve([] as MonthGroupRow[]),
  ]);

  const cedisMonthMap = new Map<string, Map<number, { total: number; mesNombre: string }>>();

  const addRow = (cedis: string, mes: number, mesNombre: string, count: number) => {
    if (!cedisMonthMap.has(cedis)) cedisMonthMap.set(cedis, new Map());
    const m = cedisMonthMap.get(cedis)!;
    const existing = m.get(mes);
    if (existing) existing.total += count;
    else m.set(mes, { total: count, mesNombre });
  };

  for (const row of maintMonthly as MonthGroupRow[]) addRow(row.cedis, row.mes, row.mesNombre, row._count.id);
  for (const row of instMonthly as MonthGroupRow[]) addRow(row.cedis, row.mes, row.mesNombre, row._count.id);

  const result: CedisGrowthRow[] = [];
  for (const [cedis, monthMap] of cedisMonthMap) {
    const months = [...monthMap.entries()].sort((a, b) => a[0] - b[0]);
    const last = months[months.length - 1];
    const prev = months.length >= 2 ? months[months.length - 2] : null;
    result.push({
      cedis,
      lastMes: last[0],
      lastMesNombre: last[1].mesNombre,
      growth: prev ? last[1].total - prev[1].total : 0,
      lastMonthTotal: last[1].total,
    });
  }

  return result.sort((a, b) => b.growth - a.growth);
}

export interface CedisMonthlyRow {
  mes: number;
  mesNombre: string;
  maintenanceCount: number;
  installationCount: number;
  total: number;
}

export async function getCedisMonthlySeries(cedis: string, year: number): Promise<CedisMonthlyRow[]> {
  const [maintGroups, instGroups] = await Promise.all([
    prisma.maintenance.groupBy({
      by: ['mes', 'mesNombre'],
      where: { cedis, anio: year },
      _count: { id: true },
      orderBy: { mes: 'asc' },
    }),
    prisma.installation.groupBy({
      by: ['mes', 'mesNombre'],
      where: { cedis, anio: year },
      _count: { id: true },
      orderBy: { mes: 'asc' },
    }),
  ]);

  const map = new Map<number, CedisMonthlyRow>();
  for (const row of maintGroups) {
    map.set(row.mes, { mes: row.mes, mesNombre: row.mesNombre, maintenanceCount: row._count.id, installationCount: 0, total: row._count.id });
  }
  for (const row of instGroups) {
    const existing = map.get(row.mes);
    if (existing) {
      existing.installationCount += row._count.id;
      existing.total += row._count.id;
    } else {
      map.set(row.mes, { mes: row.mes, mesNombre: row.mesNombre, maintenanceCount: 0, installationCount: row._count.id, total: row._count.id });
    }
  }
  return [...map.values()].sort((a, b) => a.mes - b.mes);
}

// ── Cedis detail score ────────────────────────────────────────────────────────

export interface CedisScoreResult {
  score: number;
  nivel: NivelCriticidad;
  reincidencias: number;
  placasUnicas: number;
  reincidentePlacas: string[];
}

export async function getCedisScore(
  cedisName: string,
  year: number,
): Promise<CedisScoreResult | null> {
  const [allMaintByCedis, allInstByCedis, placaCounts, correctivos] = await Promise.all([
    prisma.maintenance.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
    prisma.installation.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
    prisma.maintenance.groupBy({
      by: ['placa'],
      where: { cedis: cedisName, anio: year },
      _count: { id: true },
    }),
    prisma.maintenance.count({
      where: { cedis: cedisName, anio: year, ...buildMaintenanceActivityFilter('corrective') },
    }),
  ]);

  const maintMap = new Map(allMaintByCedis.map((r) => [r.cedis, r._count.id]));
  const instMap  = new Map(allInstByCedis.map((r) => [r.cedis, r._count.id]));

  let maxServices = 0;
  for (const name of new Set([...allMaintByCedis.map((r) => r.cedis), ...allInstByCedis.map((r) => r.cedis)])) {
    const total = (maintMap.get(name) ?? 0) + (instMap.get(name) ?? 0);
    if (total > maxServices) maxServices = total;
  }

  const maintenance   = maintMap.get(cedisName) ?? 0;
  const installations = instMap.get(cedisName) ?? 0;
  const totalServices = maintenance + installations;

  if (totalServices === 0) return null;

  const reincidentePlacas = placaCounts.filter((r) => r._count.id > 1).map((r) => r.placa);
  const placasUnicas  = placaCounts.length;
  const reincidencias = reincidentePlacas.length;

  const correctivos_rate   = maintenance   > 0 ? correctivos   / maintenance   : 0;
  const reincidencias_rate = placasUnicas  > 0 ? reincidencias / placasUnicas  : 0;
  const workload_norm      = maxServices   > 0 ? totalServices / maxServices   : 0;

  const score = Math.round(correctivos_rate * 40 + reincidencias_rate * 35 + workload_norm * 25);

  return { score, nivel: classifyNivel(score), reincidencias, placasUnicas, reincidentePlacas };
}

// ── Cedis recent records ──────────────────────────────────────────────────────

export interface CedisRecentMaintenanceRow {
  id: number;
  fecha: Date;
  placa: string;
  actividad: string;
  numOdt: string | null;
}

export interface CedisRecentInstallationRow {
  id: number;
  fecha: Date;
  placa: string;
  actividad: string;
  numOdt: string;
}

export interface CedisRecentRecords {
  maintenances: CedisRecentMaintenanceRow[];
  installations: CedisRecentInstallationRow[];
}

export async function getCedisRecentRecords(
  cedisName: string,
  year: number,
): Promise<CedisRecentRecords> {
  const [maintenances, installations] = await Promise.all([
    prisma.maintenance.findMany({
      where: { cedis: cedisName, anio: year },
      orderBy: { fecha: 'desc' },
      take: 10,
      select: { id: true, fecha: true, placa: true, actividad: true, numOdt: true },
    }),
    prisma.installation.findMany({
      where: { cedis: cedisName, anio: year },
      orderBy: { fecha: 'desc' },
      take: 10,
      select: { id: true, fecha: true, placa: true, actividad: true, numOdt: true },
    }),
  ]);

  return { maintenances, installations };
}
