import {
  getCedisRates,
  getConcentradoKpis,
  getConcentradoRows,
  getEquipmentRates,
  getServiceRates,
} from '@/server/concentrado/queries';

import { ConcentradoClient } from '@/app/(app)/concentrado/ConcentradoClient';

export async function ConcentradoPage() {
  const [rows, kpis, serviceRates, equipmentRates, cedisRates] =
    await Promise.all([
      getConcentradoRows(),
      getConcentradoKpis(),
      getServiceRates(),
      getEquipmentRates(),
      getCedisRates(),
    ]);

  const serialized = JSON.parse(
    JSON.stringify({ rows, kpis, serviceRates, equipmentRates, cedisRates }),
  );

  return (
    <ConcentradoClient
      initialRows={serialized.rows}
      initialKpis={serialized.kpis}
      serviceRates={serialized.serviceRates}
      equipmentRates={serialized.equipmentRates}
      cedisRates={serialized.cedisRates}
    />
  );
}
