import { getRouteDashboard } from '@/server/routes/queries';
import { parseRutasSearchParams } from '@/features/rutas/utils/search-params';
import { RutasPage } from '@/features/rutas/components/rutas-page';

export default async function RutasRoute({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | undefined>>;
}) {
  const raw = await searchParams;
  const { year, service, maintenanceType } = parseRutasSearchParams(raw);

  const data = await getRouteDashboard({ year, service, maintenanceType });

  const filtersActive =
    !!raw.year ||
    (!!raw.service && raw.service !== 'both') ||
    (!!raw.maintenanceType && raw.maintenanceType !== 'all');

  return (
    <RutasPage
      data={data}
      service={service}
      maintenanceType={maintenanceType}
      filtersActive={filtersActive}
    />
  );
}
