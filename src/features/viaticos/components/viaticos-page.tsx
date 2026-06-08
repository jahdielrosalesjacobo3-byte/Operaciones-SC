import { getViaticos, getViaticoKpis, getActiveOtCatalogos, getActiveMediosPago } from '@/server/viaticos/queries';
import { ViaticosClient } from './viaticos-client';

export async function ViaticosPage() {
  const [{ data: rows, meta }, kpis, otCatalogos, mediosPago] = await Promise.all([
    getViaticos(),
    getViaticoKpis(),
    getActiveOtCatalogos(),
    getActiveMediosPago(),
  ]);

  const serialized = JSON.parse(JSON.stringify({ rows, meta, kpis, otCatalogos, mediosPago }));

  return (
    <ViaticosClient
      initialRows={serialized.rows}
      initialMeta={serialized.meta}
      initialKpis={serialized.kpis}
      otCatalogos={serialized.otCatalogos}
      mediosPago={serialized.mediosPago}
    />
  );
}
