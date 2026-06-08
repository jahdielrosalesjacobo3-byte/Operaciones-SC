// Domain: validation

import { prisma } from '@/server/prisma/client';
import { getActiveVehicles } from '@/server/vehicle/queries';

export interface ValidationCaptureOptions {
  technicians: string[];
  ots: { ot: string; proyecto: string; cliente: string }[];
  units: string[];
  regions: string[];
}

async function getValidationUnitOptions(): Promise<string[]> {
  const vehicles = await getActiveVehicles();
  return vehicles.map((v) => v.plate);
}

export async function getValidationCaptureOptions(): Promise<ValidationCaptureOptions> {
  const [techRows, otRows, units, regionRows] = await Promise.all([
    prisma.technician.findMany({
      where: { active: true },
      select: { name: true },
      orderBy: { name: 'asc' },
    }),
    prisma.otCatalogo.findMany({
      where: { activo: true },
      select: { ot: true, proyecto: true, cliente: true },
      orderBy: { ot: 'asc' },
    }),
    getValidationUnitOptions(),
    prisma.carrierUnit.groupBy({
      by: ['region'],
      where: { region: { not: null } },
      orderBy: { region: 'asc' },
    }),
  ]);

  return {
    technicians: techRows.map((r) => r.name),
    ots: otRows.map((r) => ({
      ot: r.ot,
      proyecto: r.proyecto,
      cliente: r.cliente ?? '',
    })),
    units,
    regions: regionRows.map((r) => r.region).filter((v): v is string => v !== null),
  };
}
