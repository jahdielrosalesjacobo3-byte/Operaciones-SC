import { z } from 'zod';
import { parseOperationalYear } from '@/shared/utils/year';
import type { ServiceFilter, MaintenanceTypeFilter } from '@/server/routes/queries';

const schema = z.object({
  year: z.string().optional(),
  service: z.string().optional(),
  maintenanceType: z.string().optional(),
});

export function parseRutasSearchParams(input: z.input<typeof schema>) {
  const sp = schema.parse(input);

  const year = parseOperationalYear(sp.year);

  const service: ServiceFilter =
    sp.service === 'maintenance' || sp.service === 'installation' || sp.service === 'both'
      ? sp.service
      : 'both';

  const maintenanceType: MaintenanceTypeFilter =
    sp.maintenanceType === 'preventive' || sp.maintenanceType === 'corrective'
      ? sp.maintenanceType
      : 'all';

  return { year, service, maintenanceType };
}
