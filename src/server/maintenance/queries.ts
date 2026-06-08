// Domain: maintenance

import { buildMaintenanceActivityFilter } from '@/server/domain/maintenance';
import { prisma } from '@/lib/prisma';
import { buildFechaRangeFilter } from '@/shared/utils/date';
import {
  VALID_PAGE_SIZES,
  type ValidPageSize,
  parsePageSize,
  buildPaginationMeta,
} from '@/shared/utils/pagination';

export { VALID_PAGE_SIZES, type ValidPageSize };

export async function getMaintenanceCount(): Promise<number> {
  return prisma.maintenance.count();
}

export type TipoFilter = 'correctivo' | 'preventivo' | 'otro' | undefined;

function tipoWhere(tipo: TipoFilter): object | undefined {
  if (tipo === 'correctivo') return buildMaintenanceActivityFilter('corrective');
  if (tipo === 'preventivo') return buildMaintenanceActivityFilter('preventive');
  if (tipo === 'otro') return {
    NOT: [
      buildMaintenanceActivityFilter('corrective'),
      buildMaintenanceActivityFilter('preventive'),
    ],
  };
  return undefined;
}

interface GetMaintenancesParams {
  page?: number;
  pageSize?: number;
  q?: string;
  year?: number;
  tipo?: TipoFilter;
  cedis?: string;
  placa?: string;
  reincidencias?: boolean;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD (inclusivo)
}

export interface MaintenancesMeta {
  page: number;
  pageSize: ValidPageSize;
  total: number;
  totalPages: number;
  count: number;
}

export async function getMaintenances(params: GetMaintenancesParams = {}) {
  const pageSize = parsePageSize(params.pageSize);

  const where: object[] = [];
  if (params.year) where.push({ anio: params.year });
  if (params.cedis) where.push({ cedis: { contains: params.cedis } });
  if (params.placa) where.push({ placa: { contains: params.placa } });
  const fechaRange = buildFechaRangeFilter(params.desde, params.hasta);
  if (fechaRange) where.push({ fecha: fechaRange });
  if (params.q) {
    where.push({
      OR: [
        { placa: { contains: params.q } },
        { actividad: { contains: params.q } },
        { cedis: { contains: params.q } },
      ],
    });
  }
  if (params.reincidencias) {
    const correctivoFilter = buildMaintenanceActivityFilter('corrective');
    const reincidentBase: Record<string, unknown> = { ...correctivoFilter };
    if (params.year) reincidentBase.anio = params.year;
    if (params.cedis) reincidentBase.cedis = { contains: params.cedis };

    const grouped = await prisma.maintenance.groupBy({
      by: ['placa'],
      where: reincidentBase,
      having: { placa: { _count: { gte: 3 } } },
    });

    const reincidentPlates = grouped.map((r) => r.placa);

    if (reincidentPlates.length === 0) {
      const meta: MaintenancesMeta = { page: 1, pageSize, total: 0, totalPages: 0, count: 0 };
      return { data: [], meta };
    }

    where.push({ placa: { in: reincidentPlates } });
    if (!params.tipo) {
      where.push(correctivoFilter);
    }
  }

  const tipoClause = tipoWhere(params.tipo);
  if (tipoClause) where.push(tipoClause);

  const combinedWhere = where.length > 0 ? { AND: where } : {};

  // Count first to normalize page against actual totalPages
  const total = await prisma.maintenance.count({ where: combinedWhere });
  const { page, totalPages, skip, take } = buildPaginationMeta(total, params.page, pageSize);

  const data = await prisma.maintenance.findMany({
    where: combinedWhere,
    orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
    take,
    skip,
  });

  const meta: MaintenancesMeta = { page, pageSize, total, totalPages, count: data.length };
  return { data, meta };
}

export interface MaintenanceAnalytics {
  total: number;
  correctivos: number;
  preventivos: number;
  otros: number;
  cedisUnicos: number;
  visitasUnicas: number;
  placasUnicas: number;
  topCedis: { cedis: string; count: number }[];
  topPlacas: { placa: string; count: number }[];
}

export async function getMaintenanceAnalytics(year: number): Promise<MaintenanceAnalytics> {
  const base = { anio: year };

  const [
    total,
    correctivos,
    preventivos,
    topCedisRaw,
    topPlacasRaw,
    cedisUniqRaw,
    placasUniqRaw,
    visitasUniqRaw,
  ] = await Promise.all([
    prisma.maintenance.count({ where: base }),
    prisma.maintenance.count({ where: { ...base, ...buildMaintenanceActivityFilter('corrective') } }),
    prisma.maintenance.count({ where: { ...base, ...buildMaintenanceActivityFilter('preventive') } }),
    prisma.maintenance.groupBy({
      by: ['cedis'],
      where: base,
      _count: { cedis: true },
      orderBy: { _count: { cedis: 'desc' } },
      take: 5,
    }),
    prisma.maintenance.groupBy({
      by: ['placa'],
      where: base,
      _count: { placa: true },
      orderBy: { _count: { placa: 'desc' } },
      take: 5,
    }),
    prisma.maintenance.groupBy({ by: ['cedis'], where: base }),
    prisma.maintenance.groupBy({ by: ['placa'], where: base }),
    prisma.maintenance.groupBy({ by: ['fecha', 'cedis'], where: base }),
  ]);

  return {
    total,
    correctivos,
    preventivos,
    otros: total - correctivos - preventivos,
    cedisUnicos: cedisUniqRaw.length,
    visitasUnicas: visitasUniqRaw.length,
    placasUnicas: placasUniqRaw.length,
    topCedis: topCedisRaw.map((r) => ({ cedis: r.cedis, count: r._count.cedis })),
    topPlacas: topPlacasRaw.map((r) => ({ placa: r.placa, count: r._count.placa })),
  };
}
