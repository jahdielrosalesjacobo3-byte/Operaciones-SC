import { buildMaintenanceActivityFilter } from '@/server/domain/maintenance';
import { normalizeGeoLabel } from '@/server/domain/geo';
import { prisma } from '@/server/prisma/client';

// ── Types ─────────────────────────────────────────────────────────────────────

export type NivelCriticidad = 'Crítico' | 'Alto' | 'Medio' | 'Bajo';

export interface OperationalOverview {
  correctivos: number;
  preventivos: number;
  otros: number;
  instalaciones: number;
  totalServicios: number;
  reincidenciasCount: number;
  placasUnicas: number;
}

export interface CedisCriticalityRow {
  cedis: string;
  totalServices: number;
  maintenance: number;
  correctivos: number;
  instalaciones: number;
  reincidencias: number;
  placasUnicas: number;
  score: number;
  nivel: NivelCriticidad;
}

export interface TechnicianLoadRow {
  responsable: string;
  assignments: number;
}

export interface VehicleIncidentRow {
  placa: string;
  correctivos: number;
  cedis: string;
}

export interface FixedTechnicianRecommendation {
  cedis: string;
  score: number;
  nivel: NivelCriticidad;
  totalServices: number;
  correctivos: number;
  reincidencias: number;
}

// ── Helpers ───────────────────────────────────────────────────────────────────

export function classifyNivel(score: number): NivelCriticidad {
  if (score >= 55) return 'Crítico';
  if (score >= 35) return 'Alto';
  if (score >= 15) return 'Medio';
  return 'Bajo';
}

// ── Functions ─────────────────────────────────────────────────────────────────

export async function getOperationalOverview(year: number): Promise<OperationalOverview> {
  const [correctivos, preventivos, total, instalaciones, placaCedisPairs, placasUniqRaw] =
    await Promise.all([
      prisma.maintenance.count({ where: { anio: year, ...buildMaintenanceActivityFilter('corrective') } }),
      prisma.maintenance.count({ where: { anio: year, ...buildMaintenanceActivityFilter('preventive') } }),
      prisma.maintenance.count({ where: { anio: year } }),
      prisma.installation.count({ where: { anio: year } }),
      prisma.maintenance.groupBy({ by: ['placa', 'cedis'], where: { anio: year }, _count: { id: true } }),
      prisma.maintenance.groupBy({ by: ['placa'], where: { anio: year } }),
    ]);

  const reincidenciasCount = placaCedisPairs.filter((p) => p._count.id > 1).length;

  return {
    correctivos,
    preventivos,
    otros: total - correctivos - preventivos,
    instalaciones,
    totalServicios: total + instalaciones,
    reincidenciasCount,
    placasUnicas: placasUniqRaw.length,
  };
}

export async function getCriticalCedis(year: number): Promise<CedisCriticalityRow[]> {
  const [maintByCedis, correctivoByCedis, instByCedis, placaCedisPairs] = await Promise.all([
    prisma.maintenance.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
    prisma.maintenance.groupBy({
      by: ['cedis'],
      where: { anio: year, ...buildMaintenanceActivityFilter('corrective') },
      _count: { id: true },
    }),
    prisma.installation.groupBy({ by: ['cedis'], where: { anio: year }, _count: { id: true } }),
    prisma.maintenance.groupBy({ by: ['placa', 'cedis'], where: { anio: year }, _count: { id: true } }),
  ]);

  const maintMap      = new Map(maintByCedis.map((r) => [r.cedis, r._count.id]));
  const correctivoMap = new Map(correctivoByCedis.map((r) => [r.cedis, r._count.id]));
  const instMap       = new Map(instByCedis.map((r) => [r.cedis, r._count.id]));

  const reincidenciasMap  = new Map<string, number>();
  const placasUnicasMap   = new Map<string, Set<string>>();

  for (const row of placaCedisPairs) {
    if (!placasUnicasMap.has(row.cedis)) placasUnicasMap.set(row.cedis, new Set());
    placasUnicasMap.get(row.cedis)!.add(row.placa);
    if (row._count.id > 1) {
      reincidenciasMap.set(row.cedis, (reincidenciasMap.get(row.cedis) ?? 0) + 1);
    }
  }

  const allCedis = new Set([
    ...maintByCedis.map((r) => r.cedis),
    ...instByCedis.map((r) => r.cedis),
  ]);

  const rows: CedisCriticalityRow[] = [];
  let maxServices = 0;

  for (const cedis of allCedis) {
    const maint = maintMap.get(cedis) ?? 0;
    const inst  = instMap.get(cedis) ?? 0;
    const total = maint + inst;
    if (total > maxServices) maxServices = total;
    rows.push({
      cedis,
      totalServices: total,
      maintenance: maint,
      correctivos: correctivoMap.get(cedis) ?? 0,
      instalaciones: inst,
      reincidencias: reincidenciasMap.get(cedis) ?? 0,
      placasUnicas: placasUnicasMap.get(cedis)?.size ?? 0,
      score: 0,
      nivel: 'Bajo',
    });
  }

  for (const row of rows) {
    const correctivos_rate   = row.maintenance > 0  ? row.correctivos  / row.maintenance  : 0;
    const reincidencias_rate = row.placasUnicas > 0 ? row.reincidencias / row.placasUnicas : 0;
    const workload_norm      = maxServices > 0       ? row.totalServices / maxServices      : 0;

    row.score = Math.round(correctivos_rate * 40 + reincidencias_rate * 35 + workload_norm * 25);
    row.nivel = classifyNivel(row.score);
  }

  return rows.sort((a, b) => b.score - a.score).slice(0, 15);
}

export async function getTechnicianLoad(): Promise<TechnicianLoadRow[]> {
  const groups = await prisma.planning.groupBy({
    by: ['responsable'],
    where: { responsable: { not: null } },
    _count: { id: true },
    orderBy: { _count: { id: 'desc' } },
    take: 10,
  });
  return groups.map((g) => ({ responsable: g.responsable!, assignments: g._count.id }));
}

export async function getVehicleIncidents(year: number): Promise<VehicleIncidentRow[]> {
  const [incidentsByPlaca, cedisForPlaca] = await Promise.all([
    prisma.maintenance.groupBy({
      by: ['placa'],
      where: { anio: year, ...buildMaintenanceActivityFilter('corrective') },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
      take: 10,
    }),
    prisma.maintenance.groupBy({
      by: ['placa', 'cedis'],
      where: { anio: year, ...buildMaintenanceActivityFilter('corrective') },
      _count: { id: true },
      orderBy: { _count: { id: 'desc' } },
    }),
  ]);

  const topCedisForPlaca = new Map<string, string>();
  for (const row of cedisForPlaca) {
    if (!topCedisForPlaca.has(row.placa)) topCedisForPlaca.set(row.placa, row.cedis);
  }

  return incidentsByPlaca.map((r) => ({
    placa: r.placa,
    correctivos: r._count.id,
    cedis: topCedisForPlaca.get(r.placa) ?? '—',
  }));
}

export async function getFixedTechnicianRecommendations(
  year: number,
): Promise<FixedTechnicianRecommendation[]> {
  const [criticalCedis, technicians] = await Promise.all([
    getCriticalCedis(year),
    prisma.technician.findMany({ where: { active: true }, select: { baseCedis: true } }),
  ]);

  const coveredCedis = new Set(
    technicians.map((t) => t.baseCedis).filter((c): c is string => !!c).map(normalizeGeoLabel),
  );

  return criticalCedis
    .filter((c) => c.nivel !== 'Bajo' && !coveredCedis.has(normalizeGeoLabel(c.cedis)))
    .slice(0, 5)
    .map((c) => ({
      cedis: c.cedis,
      score: c.score,
      nivel: c.nivel,
      totalServices: c.totalServices,
      correctivos: c.correctivos,
      reincidencias: c.reincidencias,
    }));
}
