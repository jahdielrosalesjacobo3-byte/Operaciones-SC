import { prisma } from '@/lib/prisma';
import { buildPaginationMeta, ValidPageSize } from '@/shared/utils/pagination';

export interface TechnicianPlanningRow {
  id: number;
  name: string;
  phone: string | null;
  specialty: string | null;
  baseCedis: string | null;
  active: boolean;
  totalPlaneaciones: number;
  comoTecnico1: number;
  comoApoyo: number;
  pendientes: number;
  enPlaneacion: number;
  planeadas: number;
  listasParaEjecutar: number;
  bloqueadas: number;
  cedisAsignados: string[];
  proximaFecha: string | null;
}

export interface TechnicianPaginationMeta {
  page: number;
  pageSize: ValidPageSize;
  totalCount: number;
  totalPages: number;
}

export interface TechnicianDashboardResult {
  technicians: TechnicianPlanningRow[];
  totalActive: number;
  totalWithPlanning: number;
  totalAssignments: number;
  totalListos: number;
  meta: TechnicianPaginationMeta;
}

export async function getTechnicianDashboard({
  q,
  page,
  pageSize = 20,
}: { q?: string; page?: number; pageSize?: ValidPageSize } = {}): Promise<TechnicianDashboardResult> {
  const [technicianRecords, planningRecords] = await Promise.all([
    prisma.technician.findMany({ orderBy: [{ active: 'desc' }, { name: 'asc' }] }),
    prisma.planning.findMany({
      select: {
        responsable: true,
        apoyo: true,
        status: true,
        cedis: true,
        fechaPlaneada: true,
      },
    }),
  ]);

  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const rows: TechnicianPlanningRow[] = technicianRecords.map((tech) => {
    const mine = planningRecords.filter((p) => {
      const esResponsable = p.responsable === tech.name;
      const esApoyo = p.apoyo ? p.apoyo.includes(tech.name) : false;
      return esResponsable || esApoyo;
    });

    const comoTecnico1 = mine.filter((p) => p.responsable === tech.name).length;
    // avoid double-counting: apoyo rows where responsable is also this tech already counted in comoTecnico1
    const comoApoyo = mine.filter(
      (p) => p.responsable !== tech.name && (p.apoyo?.includes(tech.name) ?? false),
    ).length;

    const statusCount = (s: string) => mine.filter((p) => p.status === s).length;

    const cedisSet = new Set<string>();
    for (const p of mine) {
      if (p.cedis) cedisSet.add(p.cedis);
    }

    const futuras = mine
      .filter((p) => p.fechaPlaneada !== null)
      .map((p) => p.fechaPlaneada as Date)
      .filter((d) => d >= today)
      .sort((a, b) => a.getTime() - b.getTime());

    const proximaFecha = futuras.length > 0 ? futuras[0].toISOString().slice(0, 10) : null;

    return {
      id: tech.id,
      name: tech.name,
      phone: tech.phone,
      specialty: tech.specialty,
      baseCedis: tech.baseCedis,
      active: tech.active,
      totalPlaneaciones: mine.length,
      comoTecnico1,
      comoApoyo,
      pendientes: statusCount('PENDIENTE'),
      enPlaneacion: statusCount('EN_PLANEACION'),
      planeadas: statusCount('PLANEADO'),
      listasParaEjecutar: statusCount('LISTO_PARA_EJECUTAR'),
      bloqueadas: statusCount('BLOQUEADO'),
      cedisAsignados: [...cedisSet].sort(),
      proximaFecha,
    };
  });

  // KPIs reflect global totals, unaffected by q or pagination
  const totalActive = rows.filter((r) => r.active).length;
  const totalWithPlanning = rows.filter((r) => r.totalPlaneaciones > 0).length;
  const totalAssignments = rows.reduce((s, r) => s + r.totalPlaneaciones, 0);
  const totalListos = rows.reduce((s, r) => s + r.listasParaEjecutar, 0);

  const qLower = q?.trim().toLowerCase();
  const filtered = qLower
    ? rows.filter((r) => r.name.toLowerCase().includes(qLower))
    : rows;

  const { page: safePage, totalPages, skip, take } = buildPaginationMeta(filtered.length, page, pageSize);

  return {
    technicians: filtered.slice(skip, skip + take),
    totalActive,
    totalWithPlanning,
    totalAssignments,
    totalListos,
    meta: { page: safePage, pageSize, totalCount: filtered.length, totalPages },
  };
}
