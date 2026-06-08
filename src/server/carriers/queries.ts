// Domain: carriers

import { prisma } from '@/server/prisma/client';
import {
  VALID_PAGE_SIZES,
  type ValidPageSize,
  parsePageSize,
  buildPaginationMeta,
} from '@/shared/utils/pagination';

export { VALID_PAGE_SIZES, type ValidPageSize };

export interface CarriersMeta {
  total: number;
  page: number;
  pageSize: ValidPageSize;
  totalPages: number;
  count: number;
}

const SPECIAL_VALUES = ['Pendiente', 'NO TIENE', 'x instalar', 'pendiente', 'no tiene'];
const SPECIAL_SET = new Set(SPECIAL_VALUES.map((v) => v.toLowerCase()));

type UnitStatus = 'complete' | 'pending' | 'incomplete';

function deriveUnitStatus(creds: { provider: string; identifierValue: string | null }[]): UnitStatus {
  if (creds.some((c) => c.identifierValue != null && SPECIAL_SET.has(c.identifierValue.toLowerCase()))) {
    return 'pending';
  }
  const credMap = new Map(creds.map((c) => [c.provider, c.identifierValue]));
  const isReal = (p: string) => {
    const v = credMap.get(p);
    return v != null && !SPECIAL_SET.has(v.toLowerCase());
  };
  if (isReal('altan') && isReal('globalstar') && (isReal('orion') || isReal('multicarrier'))) {
    return 'complete';
  }
  return 'incomplete';
}

export interface CarriersOverview {
  totalUnits: number;
  totalCredentials: number;
  byProvider: Record<string, number>;
  unitsWithSpecialValues: number;
  unitsWithPlaca: number;
  unitsWithCedis: number;
}

export interface CarriersOverviewParams {
  q?: string;
  cliente?: string;
  region?: string;
  ot?: string;
  provider?: string;
  cedisName?: string;
  placa?: string;
}

function buildAndClauses(params: CarriersOverviewParams): object[] {
  const andClauses: object[] = [];

  if (params.cliente) andClauses.push({ cliente: params.cliente });
  if (params.region) andClauses.push({ region: params.region });
  if (params.ot) andClauses.push({ ot: params.ot });
  if (params.cedisName) andClauses.push({ cedisName: params.cedisName });
  if (params.placa) andClauses.push({ placa: { contains: params.placa } });

  if (params.provider) {
    andClauses.push({ credentials: { some: { provider: params.provider } } });
  }

  if (params.q) {
    const q = params.q;
    andClauses.push({
      OR: [
        { idUnidad: { contains: q } },
        { cliente: { contains: q } },
        { region: { contains: q } },
        { ot: { contains: q } },
        { placa: { contains: q } },
        { cedisName: { contains: q } },
        { credentials: { some: { identifierValue: { contains: q } } } },
      ],
    });
  }

  return andClauses;
}

export async function getCarriersOverview(
  params: CarriersOverviewParams = {},
): Promise<CarriersOverview> {
  const andClauses = buildAndClauses(params);
  const unitWhere = andClauses.length > 0 ? { AND: andClauses } : {};
  const credWhere = andClauses.length > 0 ? { unit: { AND: andClauses } } : {};

  const withPlacaWhere =
    andClauses.length > 0
      ? { AND: [...andClauses, { placa: { not: null } }] }
      : { placa: { not: null } };

  const withCedisWhere =
    andClauses.length > 0
      ? { AND: [...andClauses, { regionResolved: true }] }
      : { regionResolved: true };

  const [totalUnits, totalCredentials, byProviderRaw, specialCount, withPlaca, withCedis] =
    await Promise.all([
      prisma.carrierUnit.count({ where: unitWhere }),
      prisma.carrierCredential.count({ where: credWhere }),
      prisma.carrierCredential.groupBy({
        by: ['provider'],
        _count: { id: true },
        orderBy: { _count: { id: 'desc' } },
        where: credWhere,
      }),
      prisma.carrierCredential.count({
        where: { identifierValue: { in: SPECIAL_VALUES }, ...credWhere },
      }),
      prisma.carrierUnit.count({ where: withPlacaWhere }),
      prisma.carrierUnit.count({ where: withCedisWhere }),
    ]);

  const byProvider: Record<string, number> = {};
  for (const row of byProviderRaw) {
    byProvider[row.provider] = row._count.id;
  }

  return {
    totalUnits,
    totalCredentials,
    byProvider,
    unitsWithSpecialValues: specialCount,
    unitsWithPlaca: withPlaca,
    unitsWithCedis: withCedis,
  };
}

export interface CarrierUnitRow {
  id: number;
  idUnidad: string;
  cliente: string | null;
  region: string | null;
  ot: string | null;
  placa: string | null;
  cedisName: string | null;
  regionResolved: boolean;
  credentials: {
    provider: string;
    identifierType: string;
    identifierValue: string | null;
  }[];
}

export interface GetCarrierUnitsParams extends CarriersOverviewParams {
  page?: number;
  pageSize?: number;
  activation?: 'pending';
  status?: UnitStatus;
}

export interface GetCarrierUnitsResult {
  data: CarrierUnitRow[];
  meta: CarriersMeta;
}

const UNIT_SELECT = {
  id: true,
  idUnidad: true,
  cliente: true,
  region: true,
  ot: true,
  placa: true,
  cedisName: true,
  regionResolved: true,
  credentials: {
    select: { provider: true, identifierType: true, identifierValue: true },
    orderBy: { provider: 'asc' as const },
  },
} as const;

export async function getCarrierUnits(
  params: GetCarrierUnitsParams = {},
): Promise<GetCarrierUnitsResult> {
  const pageSize = parsePageSize(params.pageSize);

  const andClauses = buildAndClauses(params);
  if (params.activation === 'pending') {
    andClauses.push({ credentials: { some: { identifierValue: { in: SPECIAL_VALUES } } } });
  }
  const where = andClauses.length > 0 ? { AND: andClauses } : {};

  if (params.status) {
    const targetStatus = params.status;
    const allUnits = await prisma.carrierUnit.findMany({
      where,
      orderBy: [{ idUnidad: 'asc' }, { id: 'asc' }],
      select: UNIT_SELECT,
    });
    const filtered = allUnits.filter((u) => deriveUnitStatus(u.credentials) === targetStatus);
    const total = filtered.length;
    const { page, totalPages, skip, take } = buildPaginationMeta(total, params.page, pageSize);
    const data = filtered.slice(skip, skip + take);
    return { data, meta: { total, page, pageSize, totalPages, count: data.length } };
  }

  const total = await prisma.carrierUnit.count({ where });
  const { page, totalPages, skip, take } = buildPaginationMeta(total, params.page, pageSize);

  const data = await prisma.carrierUnit.findMany({
    where,
    orderBy: [{ idUnidad: 'asc' }, { id: 'asc' }],
    take,
    skip,
    select: UNIT_SELECT,
  });

  return { data, meta: { total, page, pageSize, totalPages, count: data.length } };
}

export interface CarrierFilters {
  clientes: string[];
  regions: string[];
  ots: string[];
  providers: string[];
  cedisList: string[];
}

export interface T3bPendingItem {
  numOds: string | null;
  actividad: string | null;
  cedis: string | null;
  semana: string | null;
}

export interface T3bCarrierGap {
  id: number;
  idUnidad: string;
  ot: string | null;
  cliente: string | null;
  region: string | null;
  placa: string | null;
  cedisName: string | null;
  credentials: { provider: string; identifierValue: string | null }[];
  missingProviders: string[];
}

export interface T3bStatus {
  pendingRegistration: T3bPendingItem[];
  incompleteUnits: T3bCarrierGap[];
}

export async function getT3bStatus(): Promise<T3bStatus> {
  const t3bPlanning = await prisma.planning.findMany({
    where: {
      AND: [
        { actividad: { contains: 'instal' } },
        { NOT: { actividad: { contains: 'reinstal' } } },
        { NOT: { actividad: { contains: 'desinstal' } } },
        { NOT: { actividad: { contains: 'retiro' } } },
      ],
    },
    select: { numOds: true, actividad: true, cedis: true, semana: true },
  });

  // pendingRegistration = todas las instalaciones nuevas en planeación (recordatorio para el operador)
  const pendingRegistration: T3bPendingItem[] = t3bPlanning.map((p) => ({
    numOds: p.numOds,
    actividad: p.actividad,
    cedis: p.cedis,
    semana: p.semana,
  }));

  // T3B units by cliente for incomplete credential check
  const unitsByCliente = await prisma.carrierUnit.findMany({
    where: { cliente: { contains: 'T3B' } },
    select: {
      id: true, idUnidad: true, ot: true, cliente: true,
      region: true, placa: true, cedisName: true,
      credentials: { select: { provider: true, identifierValue: true } },
    },
  });

  const incompleteUnits: T3bCarrierGap[] = [];
  for (const unit of unitsByCliente) {
    const provs = new Set(unit.credentials.map((c) => c.provider));
    const missing: string[] = [];
    if (!provs.has('altan')) missing.push('Altan');
    if (!provs.has('globalstar')) missing.push('Globalstar');
    if (!provs.has('orion') && !provs.has('multicarrier')) missing.push('Orion/Multicarrier');
    if (missing.length > 0) {
      incompleteUnits.push({
        id: unit.id,
        idUnidad: unit.idUnidad,
        ot: unit.ot,
        cliente: unit.cliente,
        region: unit.region,
        placa: unit.placa,
        cedisName: unit.cedisName,
        credentials: unit.credentials,
        missingProviders: missing,
      });
    }
  }

  return { pendingRegistration, incompleteUnits };
}

export async function getCarrierFilters(): Promise<CarrierFilters> {
  const [clienteRows, regionRows, otRows, providerRows, cedisRows] = await Promise.all([
    prisma.carrierUnit.groupBy({
      by: ['cliente'],
      where: { cliente: { not: null } },
      orderBy: { cliente: 'asc' },
    }),
    prisma.carrierUnit.groupBy({
      by: ['region'],
      where: { region: { not: null } },
      orderBy: { region: 'asc' },
    }),
    prisma.carrierUnit.groupBy({
      by: ['ot'],
      where: { ot: { not: null } },
      orderBy: { ot: 'asc' },
    }),
    prisma.carrierCredential.groupBy({
      by: ['provider'],
      orderBy: { provider: 'asc' },
    }),
    prisma.carrierUnit.groupBy({
      by: ['cedisName'],
      where: { cedisName: { not: null } },
      orderBy: { cedisName: 'asc' },
    }),
  ]);

  return {
    clientes: clienteRows.map((r) => r.cliente).filter((v): v is string => v !== null),
    regions: regionRows.map((r) => r.region).filter((v): v is string => v !== null),
    ots: otRows.map((r) => r.ot).filter((v): v is string => v !== null),
    providers: providerRows.map((r) => r.provider),
    cedisList: cedisRows.map((r) => r.cedisName).filter((v): v is string => v !== null),
  };
}
