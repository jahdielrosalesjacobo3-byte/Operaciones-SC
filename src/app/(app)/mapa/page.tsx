import { getMapDashboard } from '@/server/map/queries';
import { parseMapSearchParams } from '@/features/mapa/utils/search-params';
import { MapaPage } from '@/features/mapa/components/mapa-page';

export default async function MapaRoute({
  searchParams,
}: {
  searchParams: Promise<{ year?: string; service?: string; maintenanceType?: string }>;
}) {
  const raw = await searchParams;
  const { year, service, maintenanceType } = parseMapSearchParams(raw);

  const data = await getMapDashboard({ year, service, maintenanceType });

  const filtersActive =
    !!raw.year ||
    (!!raw.service && raw.service !== 'both') ||
    (!!raw.maintenanceType && raw.maintenanceType !== 'all');

  return <MapaPage data={data} filtersActive={filtersActive} />;
}
