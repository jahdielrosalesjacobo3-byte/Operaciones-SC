import { MAX_QUERY_PAGE_SIZE } from '@/config/operational';
import { prisma } from '@/server/prisma/client';

/**
 * Sugiere el siguiente número de ODS (secuencial) tomando como base la ODS más
 * reciente registrada. Fuente canónica: `OdtConcentrate` (concentrado de ODS por
 * fecha de servicio); se incluye `Planning` para no colisionar con planeaciones
 * recién creadas. Conserva el prefijo y el padding detectados (ej. ODS-1042 → ODS-1043).
 */
export async function getNextOdsSuggestion(): Promise<string> {
  const [concentrates, plans] = await Promise.all([
    prisma.odtConcentrate.findMany({ select: { numOds: true } }),
    prisma.planning.findMany({ where: { numOds: { not: null } }, select: { numOds: true } }),
  ]);

  const values = [...concentrates, ...plans]
    .map((row) => row.numOds)
    .filter((v): v is string => Boolean(v));

  let maxNum = 0;
  let prefix = 'ODS-';
  let pad = 4;
  for (const ods of values) {
    const match = ods.match(/(\d+)\s*$/);
    if (!match) continue;
    const num = parseInt(match[1], 10);
    if (num > maxNum) {
      maxNum = num;
      prefix = ods.slice(0, ods.length - match[1].length);
      pad = match[1].length;
    }
  }

  if (maxNum === 0) return 'ODS-1001';
  return `${prefix}${String(maxNum + 1).padStart(pad, '0')}`;
}

interface GetPlanningParams {
  limit?: number;
  offset?: number;
  q?: string;
  status?: string;
  semana?: string;
  responsable?: string;
}

export async function getPlanning(params: GetPlanningParams = {}) {
  const limit = Math.min(
    Number.isNaN(params.limit ?? 50) ? 50 : (params.limit ?? 50),
    MAX_QUERY_PAGE_SIZE,
  );
  const offset = isNaN(params.offset ?? 0) ? 0 : (params.offset ?? 0);

  const where: Record<string, unknown> = {};
  if (params.status) where.status = params.status;
  if (params.semana) where.semana = params.semana;
  if (params.responsable) where.responsable = { contains: params.responsable };
  if (params.q) {
    where.OR = [
      { numOds: { contains: params.q } },
      { actividad: { contains: params.q } },
      { cedis: { contains: params.q } },
      { responsable: { contains: params.q } },
      { ciudad: { contains: params.q } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.planning.findMany({
      where,
      orderBy: { createdAt: 'desc' },
      take: limit,
      skip: offset,
    }),
    prisma.planning.count({ where }),
  ]);

  return { data, meta: { limit, offset, count: data.length, total } };
}

export async function getPlanningCount(): Promise<number> {
  return prisma.planning.count();
}

export async function getPlanningByStatus() {
  const statuses = ['PENDIENTE', 'EN_PLANEACION', 'PLANEADO', 'LISTO_PARA_EJECUTAR', 'BLOQUEADO'];
  const groups = await prisma.planning.groupBy({
    by: ['status'],
    _count: { id: true },
  });
  const countMap = new Map(groups.map((g) => [g.status, g._count.id]));
  return statuses.map((status) => ({ status, count: countMap.get(status) ?? 0 }));
}
