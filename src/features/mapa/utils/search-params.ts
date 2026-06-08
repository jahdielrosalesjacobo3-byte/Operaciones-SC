import { z } from 'zod';
import { parseOperationalYear } from '@/shared/utils/year';

const ServiceFilterSchema = z.enum(['both', 'maintenance', 'installation']).default('both');
const MaintenanceTypeFilterSchema = z.enum(['all', 'preventive', 'corrective']).default('all');

export interface MapSearchParams {
  year: number;
  service: 'both' | 'maintenance' | 'installation';
  maintenanceType: 'all' | 'preventive' | 'corrective';
}

export function parseMapSearchParams(raw: {
  year?: string;
  service?: string;
  maintenanceType?: string;
}): MapSearchParams {
  const year = parseOperationalYear(raw.year);
  const service = ServiceFilterSchema.catch('both').parse(raw.service);
  const maintenanceType = MaintenanceTypeFilterSchema.catch('all').parse(raw.maintenanceType);
  return { year, service, maintenanceType };
}
