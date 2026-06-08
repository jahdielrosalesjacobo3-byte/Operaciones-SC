// Domain: validation

import { prisma } from '@/server/prisma/client';
import { buildFechaRangeFilter } from '@/shared/utils/date';
import { VALID_PAGE_SIZES, type ValidPageSize, buildPaginationMeta } from '@/shared/utils/pagination';
import {
  CHECKLIST_INSTALACION,
  CHECKLIST_MONITOREO,
  type ValidacionTipo,
  type ValidationView,
  type ValidationEstatus,
  type ValidationRow,
  type ValidationKpis,
  type ValidationInventoryKpis,
} from '@/features/validation/types';

export { VALID_PAGE_SIZES, type ValidPageSize };

interface QueryParams {
  q?: string;
  view?: ValidationView;
  servicio?: string;
  tecnico?: string;
  unidad?: string;
  ticket?: string;
  year?: number;
  desde?: string; // YYYY-MM-DD
  hasta?: string; // YYYY-MM-DD (inclusivo)
  page?: number;
  pageSize?: ValidPageSize;
}

function buildWhere(params: Omit<QueryParams, 'page' | 'pageSize'>) {
  const and: object[] = [];

  if (params.view === 'inventario') and.push({ tipo: 'instalacion' });
  else if (params.view === 'estado') and.push({ tipo: 'monitoreo' });

  if (params.servicio) and.push({ servicio: params.servicio });
  if (params.tecnico) and.push({ tecnico: { contains: params.tecnico } });
  if (params.unidad) and.push({ unidad: { contains: params.unidad } });
  if (params.ticket) and.push({ ticket: { contains: params.ticket } });
  if (params.year) and.push({ anio: params.year });

  const fechaRange = buildFechaRangeFilter(params.desde, params.hasta);
  if (fechaRange) and.push({ fecha: fechaRange });

  if (params.q) {
    const q = params.q;
    and.push({
      OR: [
        { unidad: { contains: q } },
        { tecnico: { contains: q } },
        { ticket: { contains: q } },
        { ot: { contains: q } },
        { region: { contains: q } },
        { servicio: { contains: q } },
      ],
    });
  }

  return and.length > 0 ? { AND: and } : {};
}

function deriveEstatus(checked: number, total: number): ValidationEstatus {
  if (total === 0 || checked === 0) return 'vacio';
  if (checked === total) return 'completo';
  return 'parcial';
}

export async function getValidacionKpis(
  params: Omit<QueryParams, 'page' | 'pageSize'>
): Promise<ValidationKpis> {
  const where = buildWhere(params);

  const [total, incompletos] = await Promise.all([
    prisma.validationRecord.count({ where }),
    prisma.validationRecord.count({
      where: { ...where, items: { some: { valor: false } } },
    }),
  ]);

  return { total, completos: total - incompletos, incompletos };
}

export async function getInventarioKpis(
  params: Omit<QueryParams, 'page' | 'pageSize'>
): Promise<ValidationInventoryKpis> {
  const where = buildWhere(params);

  const [total, piezasAgg, equiposDistintos] = await Promise.all([
    prisma.validationRecord.count({ where }),
    prisma.validationInventoryItem.aggregate({
      _sum: { cantidad: true },
      where: { record: where },
    }),
    prisma.validationInventoryItem.findMany({
      where: { record: where },
      distinct: ['equipo'],
      select: { equipo: true },
    }),
  ]);

  return {
    total,
    totalPiezas: piezasAgg._sum.cantidad ?? 0,
    tiposUsados: equiposDistintos.length,
  };
}

export async function getValidacionRecords(params: QueryParams): Promise<{
  rows: ValidationRow[];
  total: number;
  page: number;
  totalPages: number;
  pageSize: ValidPageSize;
}> {
  const pageSize = params.pageSize ?? 20;
  const where = buildWhere(params);

  const total = await prisma.validationRecord.count({ where });
  const { page, totalPages, skip, take } = buildPaginationMeta(total, params.page, pageSize);

  const records = await prisma.validationRecord.findMany({
    where,
    include: {
      items: { select: { campo: true, valor: true } },
      inventoryItems: { select: { equipo: true, cantidad: true }, orderBy: { equipo: 'asc' } },
    },
    orderBy: { fecha: 'desc' },
    skip,
    take,
  });

  const rows: ValidationRow[] = records.map((r) => {
    const hasInventoryItems = r.inventoryItems.length > 0;

    if (r.tipo === 'instalacion' && hasInventoryItems) {
      // New-style inventory record: quantity-based
      const totalPiezas = r.inventoryItems.reduce((s, i) => s + i.cantidad, 0);
      return {
        id: r.id,
        tipo: r.tipo as ValidacionTipo,
        ot: r.ot,
        region: r.region,
        unidad: r.unidad,
        fecha: r.fecha,
        servicio: r.servicio,
        tecnico: r.tecnico,
        ticket: r.ticket,
        totalItems: r.inventoryItems.length,
        checkedItems: totalPiezas,
        estatus: totalPiezas > 0 ? 'completo' : 'vacio',
        inventoryItems: r.inventoryItems,
      };
    }

    // Legacy or monitoreo: checklist-based
    const checklist =
      r.tipo === 'instalacion'
        ? (CHECKLIST_INSTALACION as readonly string[])
        : (CHECKLIST_MONITOREO as readonly string[]);
    const totalItems = checklist.length;
    const checkedItems = r.items.filter((i) => i.valor).length;
    return {
      id: r.id,
      tipo: r.tipo as ValidacionTipo,
      ot: r.ot,
      region: r.region,
      unidad: r.unidad,
      fecha: r.fecha,
      servicio: r.servicio,
      tecnico: r.tecnico,
      ticket: r.ticket,
      totalItems,
      checkedItems,
      estatus: deriveEstatus(checkedItems, totalItems),
    };
  });

  return { rows, total, page, totalPages, pageSize };
}

export async function getValidacionFilters(view?: ValidationView): Promise<{
  tecnicos: string[];
  years: number[];
}> {
  const tipoWhere =
    view === 'inventario'
      ? { tipo: 'instalacion' }
      : view === 'estado'
        ? { tipo: 'monitoreo' }
        : {};

  const [tecnicosRaw, yearsRaw] = await Promise.all([
    prisma.validationRecord.findMany({
      where: { ...tipoWhere, tecnico: { not: null } },
      select: { tecnico: true },
      distinct: ['tecnico'],
      orderBy: { tecnico: 'asc' },
    }),
    prisma.validationRecord.findMany({
      where: tipoWhere,
      select: { anio: true },
      distinct: ['anio'],
      orderBy: { anio: 'desc' },
    }),
  ]);

  return {
    tecnicos: tecnicosRaw.map((r) => r.tecnico!),
    years: yearsRaw.map((r) => r.anio),
  };
}
