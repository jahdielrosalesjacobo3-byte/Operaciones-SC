import { prisma } from '@/lib/prisma';
import type { VehicleEvent, VehicleStats } from '@/types';

// ─── Catalog queries ──────────────────────────────────────────────────────────

export async function getActiveVehicles(): Promise<
  { id: number; plate: string; name: string; active: boolean }[]
> {
  const rows = await prisma.vehicle.findMany({
    where: { active: true, plate: { not: '' } },
    select: { id: true, plate: true, name: true, active: true },
    orderBy: [{ active: 'desc' }, { plate: 'asc' }],
  });
  return rows.filter((r): r is typeof r & { plate: string } => r.plate !== null);
}

export async function getVehiclesCatalog(params: { q?: string }): Promise<
  { id: number; plate: string; name: string; active: boolean }[]
> {
  const q = params.q?.trim();
  const where = q
    ? {
        plate: { not: '' as string },
        OR: [
          { plate: { contains: q } },
          { name: { contains: q } },
        ],
      }
    : { plate: { not: '' as string } };

  const rows = await prisma.vehicle.findMany({
    where,
    select: { id: true, plate: true, name: true, active: true },
    orderBy: [{ active: 'desc' }, { plate: 'asc' }],
  });
  return rows.filter((r): r is typeof r & { plate: string } => r.plate !== null);
}

// ─── Cross-module activity summary ───────────────────────────────────────────

export interface RecentMaintenance {
  id: number;
  fecha: Date;
  actividad: string;
  cedis: string;
  numOdt: string | null;
}

export interface RecentInstallation {
  id: number;
  fecha: Date;
  actividad: string;
  cedis: string;
  numOdt: string;
  tipo: string | null;
  ticket: string | null;
}

export interface RecentValidation {
  id: number;
  fecha: Date;
  tipo: string;
  region: string | null;
  tecnico: string | null;
  servicio: string | null;
}

export interface VehicleActivitySummary {
  maintenanceCount: number;
  installationCount: number;
  validationCount: number;
  lastActivityDate: Date | null;
  lastMaintenanceDate: Date | null;
  lastInstallationDate: Date | null;
  lastValidationDate: Date | null;
  cedisSeen: string[];
  regionsSeen: string[];
  recentMaintenance: RecentMaintenance[];
  recentInstallations: RecentInstallation[];
  recentValidations: RecentValidation[];
}

export async function getVehicleActivitySummary(plate: string): Promise<VehicleActivitySummary> {
  const p = plate.trim().toUpperCase();

  const [allMaintDates, allInstDates, allValDates, recentM, recentI, recentV] = await Promise.all([
    // Counts + last dates (lightweight)
    prisma.maintenance.findMany({
      where: { placa: p },
      select: { fecha: true, cedis: true },
      orderBy: { fecha: 'desc' },
    }),
    prisma.installation.findMany({
      where: { placa: p },
      select: { fecha: true, cedis: true },
      orderBy: { fecha: 'desc' },
    }),
    prisma.validationRecord.findMany({
      where: { unidad: p },
      select: { fecha: true, region: true },
      orderBy: { fecha: 'desc' },
    }),
    // Recent 5 with display fields
    prisma.maintenance.findMany({
      where: { placa: p },
      select: { id: true, fecha: true, actividad: true, cedis: true, numOdt: true },
      orderBy: { fecha: 'desc' },
      take: 5,
    }),
    prisma.installation.findMany({
      where: { placa: p },
      select: { id: true, fecha: true, actividad: true, cedis: true, numOdt: true, tipo: true, ticket: true },
      orderBy: { fecha: 'desc' },
      take: 5,
    }),
    prisma.validationRecord.findMany({
      where: { unidad: p },
      select: { id: true, fecha: true, tipo: true, region: true, tecnico: true, servicio: true },
      orderBy: { fecha: 'desc' },
      take: 5,
    }),
  ]);

  const allDates = [
    ...allMaintDates.map((r) => r.fecha),
    ...allInstDates.map((r) => r.fecha),
    ...allValDates.map((r) => r.fecha),
  ].sort((a, b) => b.getTime() - a.getTime());

  const cedisSeen = [
    ...new Set([
      ...allMaintDates.map((r) => r.cedis),
      ...allInstDates.map((r) => r.cedis),
    ]),
  ].sort();

  const regionsSeen = [
    ...new Set(allValDates.map((r) => r.region).filter((r): r is string => r !== null)),
  ].sort();

  return {
    maintenanceCount: allMaintDates.length,
    installationCount: allInstDates.length,
    validationCount: allValDates.length,
    lastActivityDate: allDates[0] ?? null,
    lastMaintenanceDate: allMaintDates[0]?.fecha ?? null,
    lastInstallationDate: allInstDates[0]?.fecha ?? null,
    lastValidationDate: allValDates[0]?.fecha ?? null,
    cedisSeen,
    regionsSeen,
    recentMaintenance: recentM,
    recentInstallations: recentI,
    recentValidations: recentV,
  };
}

export async function getVehicleHistory(
  placa: string,
  year?: number,
): Promise<{ data: VehicleEvent[]; stats: VehicleStats }> {
  const placaTrimmed = placa.trim();
  const mainWhere = year
    ? { placa: placaTrimmed, anio: year }
    : { placa: placaTrimmed };
  const instWhere = year
    ? { placa: placaTrimmed, anio: year }
    : { placa: placaTrimmed };

  const [maintenances, installations] = await Promise.all([
    prisma.maintenance.findMany({ where: mainWhere, orderBy: { fecha: 'desc' } }),
    prisma.installation.findMany({ where: instWhere, orderBy: { fecha: 'desc' } }),
  ]);

  const events: VehicleEvent[] = [
    ...maintenances.map((m) => ({
      __typename: 'maintenance' as const,
      id: m.id,
      fecha: m.fecha,
      anio: m.anio,
      mes: m.mes,
      mesNombre: m.mesNombre,
      placa: m.placa,
      cedis: m.cedis,
      actividad: m.actividad,
      numOdt: m.numOdt,
      tipo: null,
      factura: null,
      ticket: null,
    })),
    ...installations.map((i) => ({
      __typename: 'installation' as const,
      id: i.id,
      fecha: i.fecha,
      anio: i.anio,
      mes: i.mes,
      mesNombre: i.mesNombre,
      placa: i.placa,
      cedis: i.cedis,
      actividad: i.actividad,
      numOdt: i.numOdt,
      tipo: i.tipo,
      factura: i.factura,
      ticket: i.ticket,
    })),
  ].sort((a, b) => b.fecha.getTime() - a.fecha.getTime());

  return {
    data: events,
    stats: {
      total: events.length,
      maintenanceCount: maintenances.length,
      installationCount: installations.length,
      lastService: events[0]?.fecha ?? null,
    },
  };
}

export async function getKnownUnitPlates(): Promise<string[]> {
  const [mRows, iRows, cRows] = await Promise.all([
    prisma.maintenance.findMany({ distinct: ['placa'], select: { placa: true } }),
    prisma.installation.findMany({ distinct: ['placa'], select: { placa: true } }),
    prisma.carrierUnit.findMany({
      where: { placa: { not: null } },
      distinct: ['placa'],
      select: { placa: true },
    }),
  ]);

  const seen = new Set<string>();
  const add = (p: string | null | undefined) => {
    const v = p?.trim().toUpperCase();
    if (v) seen.add(v);
  };

  mRows.forEach((r) => add(r.placa));
  iRows.forEach((r) => add(r.placa));
  cRows.forEach((r) => add(r.placa));

  return [...seen].sort();
}

export async function getVehiclePlacas(): Promise<string[]> {
  return getKnownUnitPlates();
}
