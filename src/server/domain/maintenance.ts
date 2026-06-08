export type ServiceFilter = 'maintenance' | 'installation' | 'both';
export type MaintenanceTypeFilter = 'all' | 'preventive' | 'corrective';
export type MaintenanceActivityType = 'preventive' | 'corrective' | 'other';

export function resolveServiceFilter(value?: string): ServiceFilter {
  if (
    value === 'maintenance' ||
    value === 'installation' ||
    value === 'both'
  ) {
    return value;
  }

  return 'both';
}

export function resolveMaintenanceTypeFilter(
  value?: string,
): MaintenanceTypeFilter {
  if (value === 'preventive' || value === 'corrective') {
    return value;
  }

  return 'all';
}

export function classifyMaintenanceActivity(
  actividad: string,
): MaintenanceActivityType {
  const lower = actividad.toLowerCase();

  if (lower.includes('preventivo')) return 'preventive';
  if (lower.includes('correctivo')) return 'corrective';

  return 'other';
}

export function buildMaintenanceActivityFilter(
  maintenanceType: MaintenanceTypeFilter,
): Record<string, unknown> {
  if (maintenanceType === 'preventive') {
    return { actividad: { contains: 'preventivo' } };
  }

  if (maintenanceType === 'corrective') {
    return { actividad: { contains: 'correctivo' } };
  }

  return {};
}
