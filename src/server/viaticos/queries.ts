// Domain: viaticos

import { prisma } from '@/server/prisma/client';

export interface ViaticoFilters {
  otId?: number;
  medioPagoId?: number;
  search?: string;
}

export async function getViaticos(
  filters: ViaticoFilters = {},
  limit = 100,
  offset = 0,
) {
  const where: Record<string, unknown> = {};
  if (filters.otId) where.otId = filters.otId;
  if (filters.medioPagoId) where.medioPagoId = filters.medioPagoId;
  if (filters.search) {
    const q = filters.search;
    where.OR = [
      { ticket: { contains: q } },
      { justificacion: { contains: q } },
      { ot: { ot: { contains: q } } },
    ];
  }

  const [data, total] = await Promise.all([
    prisma.viatico.findMany({
      where,
      include: {
        ot: { select: { ot: true, proyecto: true, cliente: true } },
        medioPago: { select: { nombre: true } },
      },
      orderBy: [{ fecha: 'desc' }, { id: 'desc' }],
      take: limit,
      skip: offset,
    }),
    prisma.viatico.count({ where }),
  ]);

  return { data, meta: { limit, offset, count: data.length, total } };
}

export async function getViaticoKpis() {
  const [agg, byMedioPago] = await Promise.all([
    prisma.viatico.aggregate({
      _sum: {
        total: true,
        alimentos: true,
        transporte: true,
        gasolina: true,
        casetas: true,
        hospedaje: true,
        aditiva: true,
      },
      _count: { id: true },
    }),
    prisma.viatico.groupBy({
      by: ['medioPagoId'],
      _sum: { total: true },
      _count: { id: true },
    }),
  ]);

  return {
    totalRegistros: agg._count.id,
    totalGeneral: agg._sum.total ?? 0,
    alimentos: agg._sum.alimentos ?? 0,
    transporte: agg._sum.transporte ?? 0,
    gasolina: agg._sum.gasolina ?? 0,
    casetas: agg._sum.casetas ?? 0,
    hospedaje: agg._sum.hospedaje ?? 0,
    aditiva: agg._sum.aditiva ?? 0,
    byMedioPago,
  };
}

export async function getActiveOtCatalogos() {
  return prisma.otCatalogo.findMany({
    where: { activo: true },
    orderBy: { ot: 'asc' },
    select: { id: true, ot: true, proyecto: true, cliente: true },
  });
}

export async function getAllOtCatalogos() {
  return prisma.otCatalogo.findMany({ orderBy: { ot: 'asc' } });
}

export async function getActiveMediosPago() {
  return prisma.medioPago.findMany({
    where: { activo: true },
    orderBy: { nombre: 'asc' },
    select: { id: true, nombre: true },
  });
}

export async function getAllMediosPago() {
  return prisma.medioPago.findMany({ orderBy: { nombre: 'asc' } });
}
