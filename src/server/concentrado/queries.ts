import { prisma } from '@/server/prisma/client';

export interface ConcentradoFilters {
  cedisNombre?: string;
  servicioNombre?: string;
  estatus?: string;
  facturado?: boolean;
  search?: string;
}

function buildConcentradoWhere(filters: ConcentradoFilters) {
  const { cedisNombre, estatus, facturado, search } = filters;
  return {
    ...(cedisNombre ? { cedisNombre } : {}),
    ...(estatus     ? { estatus }     : {}),
    ...(facturado !== undefined ? { facturado } : {}),
    ...(search ? {
      OR: [
        { ticket: { contains: search } },
        { numOds: { contains: search } },
        { lines: { some: { placa: { contains: search } } } },
      ],
    } : {}),
  };
}

export async function getConcentradoRows(filters: ConcentradoFilters = {}, limit = 200, offset = 0) {
  const { servicioNombre } = filters;
  return prisma.odtConcentrate.findMany({
    where: buildConcentradoWhere(filters),
    include: {
      lines: {
        include: { equipmentLines: { orderBy: { id: 'asc' as const } } },
        orderBy: { id: 'asc' as const },
        ...(servicioNombre ? { where: { servicioNombre } } : {}),
      },
    },
    orderBy: [{ fecha: 'desc' as const }, { id: 'desc' as const }],
    take: limit,
    skip: offset,
  });
}

export async function getConcentradoKpis(filters: ConcentradoFilters = {}) {
  const where = buildConcentradoWhere(filters);
  const [agg, facturadoAgg, totalOds] = await Promise.all([
    prisma.odtConcentrate.aggregate({
      where,
      _sum: { subtotal: true, servicioTotal: true, viaticos: true, equipoTotal: true },
    }),
    prisma.odtConcentrate.aggregate({
      where: { ...where, facturado: true },
      _sum: { subtotal: true },
    }),
    prisma.odtConcentrate.count({ where }),
  ]);

  const totalFacturable = agg._sum.subtotal ?? 0;
  const facturado = facturadoAgg._sum.subtotal ?? 0;

  return {
    totalOds,
    totalFacturable,
    servicios: agg._sum.servicioTotal ?? 0,
    viaticos: agg._sum.viaticos ?? 0,
    equipos: agg._sum.equipoTotal ?? 0,
    pendienteFacturar: totalFacturable - facturado,
    facturado,
  };
}

export async function getConcentradoById(id: number) {
  return prisma.odtConcentrate.findUnique({
    where: { id },
    include: {
      lines: {
        include: { equipmentLines: { orderBy: { id: 'asc' as const } } },
        orderBy: { id: 'asc' as const },
      },
    },
  });
}

export async function getServiceRates() {
  return prisma.serviceRate.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function getEquipmentRates() {
  return prisma.equipmentRate.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function getCedisRates() {
  return prisma.cedisRate.findMany({ where: { active: true }, orderBy: { cedisName: 'asc' } });
}
