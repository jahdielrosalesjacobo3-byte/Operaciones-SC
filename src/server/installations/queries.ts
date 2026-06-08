// Domain: installations

import { prisma } from '@/lib/prisma';
import { buildFechaRangeFilter } from '@/shared/utils/date';
import {
  VALID_PAGE_SIZES,
  type ValidPageSize,
  parsePageSize,
  buildPaginationMeta,
} from '@/shared/utils/pagination';

export { VALID_PAGE_SIZES, type ValidPageSize };

export async function getInstallationCount(): Promise<number> {
  return prisma.installation.count();
}

export type InstallationSubtype = 'instalacion' | 'reinstalacion' | 'sat' | 'quinta' | 'retiro' | 'otro';

// Order matters: SAT and 5ta evaluated before generic reinstal/instal
export function classifyInstallation(actividad: string): InstallationSubtype {
  const lower = actividad.toLowerCase();
  if (lower.includes('sat')) return 'sat';
  if (lower.includes('5ta') || lower.includes('quinta') || lower.includes('5 camara') || lower.includes('5 cámara')) return 'quinta';
  if (lower.includes('reinstal')) return 'reinstalacion';
  if (lower.includes('retiro') || lower.includes('desinstal')) return 'retiro';
  if (lower.includes('instal')) return 'instalacion';
  return 'otro';
}

export interface InstallationSubtypeCounts {
  instalacion: number;
  reinstalacion: number;
  sat: number;
  quinta: number;
  retiro: number;
  otro: number;
  total: number;
}

// Contexto de filtros compartido por subtype counts, analytics y la tabla:
// los KPIs siempre reflejan los mismos filtros activos que la lista.
export interface InstallationFilterParams {
  year?: number;
  q?: string;
  cedis?: string;
  placa?: string;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD (inclusivo)
}

function buildInstallationBaseWhere(params: InstallationFilterParams): Record<string, unknown> {
  const where: Record<string, unknown> = {};
  if (params.year) where.anio = params.year;
  if (params.cedis) where.cedis = { contains: params.cedis };
  if (params.placa) where.placa = { contains: params.placa };
  const fechaRange = buildFechaRangeFilter(params.desde, params.hasta);
  if (fechaRange) where.fecha = fechaRange;
  if (params.q) {
    where.OR = [
      { placa: { contains: params.q } },
      { actividad: { contains: params.q } },
      { cedis: { contains: params.q } },
      { numOdt: { contains: params.q } },
    ];
  }
  return where;
}

export async function getInstallationSubtypeCounts(params: InstallationFilterParams = {}): Promise<InstallationSubtypeCounts> {
  const where = buildInstallationBaseWhere(params);
  const rows = await prisma.installation.findMany({ where, select: { actividad: true } });
  const counts: InstallationSubtypeCounts = { instalacion: 0, reinstalacion: 0, sat: 0, quinta: 0, retiro: 0, otro: 0, total: rows.length };
  for (const row of rows) counts[classifyInstallation(row.actividad)]++;
  return counts;
}

export interface InstallationAnalytics {
  cedisUnicos: number;
  visitasUnicas: number;
  placasUnicas: number;
  topCedis: { cedis: string; count: number }[];
  byMonth: { mes: number; mesNombre: string; count: number }[];
}

// Operational KPIs mirroring getMaintenanceAnalytics: unique counts, top CEDIS, and monthly volume.
// (No top-placas ranking: installations are ~1 per plate, so it carries no signal.)
// Filtered by the same context as the subtype counts so KPIs stay in sync.
export async function getInstallationAnalytics(params: InstallationFilterParams = {}): Promise<InstallationAnalytics> {
  const where = buildInstallationBaseWhere(params);

  const rows = await prisma.installation.findMany({ where, select: { cedis: true, placa: true, fecha: true, mes: true, mesNombre: true } });

  const cedisCount = new Map<string, number>();
  const placas = new Set<string>();
  const visitas = new Set<string>();
  const monthCount = new Map<number, { mesNombre: string; count: number }>();
  for (const row of rows) {
    cedisCount.set(row.cedis, (cedisCount.get(row.cedis) ?? 0) + 1);
    placas.add(row.placa);
    visitas.add(`${row.fecha.toISOString().slice(0, 10)}|${row.cedis}`);
    const m = monthCount.get(row.mes) ?? { mesNombre: row.mesNombre, count: 0 };
    m.count++;
    monthCount.set(row.mes, m);
  }

  return {
    cedisUnicos: cedisCount.size,
    visitasUnicas: visitas.size,
    placasUnicas: placas.size,
    topCedis: [...cedisCount.entries()].sort((a, b) => b[1] - a[1]).slice(0, 5).map(([cedis, count]) => ({ cedis, count })),
    byMonth: [...monthCount.entries()].sort((a, b) => a[0] - b[0]).map(([mes, v]) => ({ mes, mesNombre: v.mesNombre, count: v.count })),
  };
}

export interface InstallationsMeta {
  page: number;
  pageSize: ValidPageSize;
  total: number;
  totalPages: number;
  count: number;
}

interface GetInstallationsParams extends InstallationFilterParams {
  page?: number;
  pageSize?: number;
  subtipo?: string;
}

export async function getInstallations(params: GetInstallationsParams = {}) {
  const pageSize = parsePageSize(params.pageSize);

  // Base context (year/cedis/placa/fecha/q) shared with KPI queries; the q OR lives
  // at the top level while subtipo OR patterns go into the AND array, so they never collide.
  const where = buildInstallationBaseWhere(params);

  const andClauses: Record<string, unknown>[] = [];

  const quintaPatterns = [
    { actividad: { contains: '5ta' } },
    { actividad: { contains: 'quinta' } },
    { actividad: { contains: '5 camara' } },
    { actividad: { contains: '5 cámara' } },
  ];

  const s = params.subtipo;
  if (s === 'sat') {
    andClauses.push({ actividad: { contains: 'sat' } });
  } else if (s === 'quinta') {
    andClauses.push({ OR: quintaPatterns });
    andClauses.push({ NOT: { actividad: { contains: 'sat' } } });
  } else if (s === 'reinstalacion') {
    andClauses.push({ actividad: { contains: 'reinstal' } });
    andClauses.push({ NOT: { actividad: { contains: 'sat' } } });
    andClauses.push({ NOT: { OR: quintaPatterns } });
  } else if (s === 'retiro') {
    andClauses.push({ OR: [{ actividad: { contains: 'retiro' } }, { actividad: { contains: 'desinstal' } }] });
  } else if (s === 'instalacion') {
    andClauses.push({ actividad: { contains: 'instal' } });
    andClauses.push({ NOT: { actividad: { contains: 'reinstal' } } });
    andClauses.push({ NOT: { actividad: { contains: 'desinstal' } } });
    andClauses.push({ NOT: { actividad: { contains: 'retiro' } } });
    andClauses.push({ NOT: { actividad: { contains: 'sat' } } });
    andClauses.push({ NOT: { OR: quintaPatterns } });
  } else if (s === 'otro') {
    andClauses.push({ NOT: { actividad: { contains: 'instal' } } });
    andClauses.push({ NOT: { actividad: { contains: 'retiro' } } });
    andClauses.push({ NOT: { actividad: { contains: 'sat' } } });
    andClauses.push({ NOT: { OR: quintaPatterns } });
  }

  if (andClauses.length > 0) where.AND = andClauses;

  // Count first to normalize page against actual totalPages
  const total = await prisma.installation.count({ where });
  const { page, totalPages, skip, take } = buildPaginationMeta(total, params.page, pageSize);

  const data = await prisma.installation.findMany({
    where,
    orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
    take,
    skip,
  });

  const meta: InstallationsMeta = { page, pageSize, total, totalPages, count: data.length };
  return { data, meta };
}
