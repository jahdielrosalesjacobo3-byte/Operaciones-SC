import { getAllTechnicians, getAllCedis, getAllVehicles } from '@/server/catalogs/queries';
import { getAllOtCatalogos, getAllMediosPago } from '@/server/viaticos/queries';
import { CatalogsClient } from './CatalogsClient';

export default async function CatalogsPage() {
  const [technicians, cedisList, vehicles, otCatalogos, mediosPago] = await Promise.all([
    getAllTechnicians(),
    getAllCedis(),
    getAllVehicles(),
    getAllOtCatalogos(),
    getAllMediosPago(),
  ]);

  return (
    <CatalogsClient
      technicians={technicians}
      cedisList={cedisList}
      vehicles={vehicles}
      otCatalogos={otCatalogos}
      mediosPago={mediosPago}
    />
  );
}
