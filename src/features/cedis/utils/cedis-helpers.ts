import type {
  CedisDashboardResult,
  CedisGrowthRow,
} from '@/server/cedis/queries';
import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';

export function getServiceLabel(service: ServiceFilter): string {
  return {
    both: 'Mantenimientos e Instalaciones',
    maintenance: 'Solo Mantenimientos',
    installation: 'Solo Instalaciones',
  }[service];
}

export function getMaintenanceTypeLabel(
  maintenanceType: MaintenanceTypeFilter,
): string {
  return {
    all: '',
    preventive: ' · Solo Preventivos',
    corrective: ' · Solo Correctivos',
  }[maintenanceType];
}

export function buildCedisKpis(
  data: CedisDashboardResult,
  service: ServiceFilter,
  maintenanceType: MaintenanceTypeFilter,
) {
  const showMaint = service !== 'installation';
  const showInst = service !== 'maintenance';

  return [
    {
      label: 'Visitas únicas',
      value: data.uniqueVisits,
      sub: 'Fechas únicas por CEDIS' as string | null,
      accent: 'border-t-slate-400',
      textColor: 'text-slate-600',
      hidden: false,
    },
    {
      label: 'Servicios totales',
      value: data.totalServices,
      sub: null as string | null,
      accent: 'border-t-indigo-500',
      textColor: 'text-indigo-600',
      hidden: false,
    },
    {
      label: 'Mantenimientos',
      value: data.totalMaintenances,
      sub: null as string | null,
      accent: 'border-t-blue-500',
      textColor: 'text-blue-600',
      hidden: !showMaint || maintenanceType !== 'all',
    },
    {
      label: 'Preventivos',
      value: data.preventiveMaintenances,
      sub:
        showMaint && maintenanceType === 'all'
          ? `${data.totalMaintenances > 0 ? Math.round((data.preventiveMaintenances / data.totalMaintenances) * 100) : 0}% del total`
          : null,
      accent: 'border-t-blue-400',
      textColor: 'text-blue-500',
      hidden: !showMaint || maintenanceType === 'corrective',
    },
    {
      label: 'Correctivos',
      value: data.correctiveMaintenances,
      sub:
        showMaint && maintenanceType === 'all'
          ? `${data.totalMaintenances > 0 ? Math.round((data.correctiveMaintenances / data.totalMaintenances) * 100) : 0}% del total`
          : null,
      accent: 'border-t-red-400',
      textColor: 'text-red-500',
      hidden: !showMaint || maintenanceType === 'preventive',
    },
    {
      label: 'Instalaciones',
      value: data.totalInstallations,
      sub: null as string | null,
      accent: 'border-t-emerald-500',
      textColor: 'text-emerald-600',
      hidden: !showInst,
    },
    {
      label: 'CEDIS activos',
      value: data.activeCedisCount,
      sub: null as string | null,
      accent: 'border-t-amber-500',
      textColor: 'text-amber-600',
      hidden: false,
    },
  ].filter((item) => !item.hidden);
}

export function buildCedisRankings(
  data: CedisDashboardResult,
  growthData: CedisGrowthRow[],
  service: ServiceFilter,
  maintenanceType: MaintenanceTypeFilter,
) {
  const rankVolume = data.cards.slice(0, 10);
  const rankCorrectivos =
    service !== 'installation' && maintenanceType !== 'preventive'
      ? [...data.cards]
          .sort((a, b) => b.correctiveCount - a.correctiveCount)
          .slice(0, 10)
      : [];
  const rankGrowth = growthData.slice(0, 10);

  return {
    rankVolume,
    rankCorrectivos,
    rankGrowth,
    maxVolume: rankVolume[0]?.totalServices ?? 1,
    maxCorrectivo: rankCorrectivos[0]?.correctiveCount ?? 1,
    maxGrowth: Math.max(...rankGrowth.map((row) => row.growth), 1),
  };
}
