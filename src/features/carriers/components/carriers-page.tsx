import {
  getCarriersOverview,
  getCarrierFilters,
  getCarrierUnits,
  getT3bStatus,
  type T3bStatus,
} from '@/server/carriers/queries';
import { parseCarriersSearchParams } from '../utils/search-params';
import { CarriersHeader } from './carriers-header';
import { CarriersStatusStrip } from './carriers-status-strip';
import { CarriersKpiGrid } from './carriers-kpi-grid';
import { CarriersTable } from './carriers-table';
import { CarriersFilterBar } from './filter-bar';
import { CarriersPaginationControls } from './pagination-controls';
import { T3bAlert } from './t3b-alert';

interface CarriersPageProps {
  searchParams: Promise<{
    q?: string;
    cliente?: string;
    region?: string;
    ot?: string;
    provider?: string;
    cedisName?: string;
    placa?: string;
    activation?: string;
    status?: string;
    page?: string;
    pageSize?: string;
  }>;
}

export async function CarriersPage({ searchParams }: CarriersPageProps) {
  const {
    query,
    filterCliente,
    filterRegion,
    filterOt,
    filterProvider,
    filterCedis,
    filterPlaca,
    filterActivation,
    filterStatus,
    pageNum,
    pageSizeNum,
  } = parseCarriersSearchParams(await searchParams);

  let overview: Awaited<ReturnType<typeof getCarriersOverview>>;
  let filters: Awaited<ReturnType<typeof getCarrierFilters>>;
  let result: Awaited<ReturnType<typeof getCarrierUnits>>;
  let t3b: T3bStatus = { pendingRegistration: [], incompleteUnits: [] };

  try {
    [overview, filters, result, t3b] = await Promise.all([
      getCarriersOverview({
        q: query,
        cliente: filterCliente,
        region: filterRegion,
        ot: filterOt,
        provider: filterProvider,
        cedisName: filterCedis,
        placa: filterPlaca,
      }),
      getCarrierFilters(),
      getCarrierUnits({
        q: query,
        cliente: filterCliente,
        region: filterRegion,
        ot: filterOt,
        provider: filterProvider,
        cedisName: filterCedis,
        placa: filterPlaca,
        activation: filterActivation,
        status: filterStatus,
        page: pageNum,
        pageSize: pageSizeNum,
      }),
      getT3bStatus(),
    ]);
  } catch {
    return (
      <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
        <div className="p-8">
          <h1 className="mb-2 font-heading text-xl font-bold text-brand-text">Carriers</h1>
          <p className="text-sm text-red-500">Error al cargar datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const { data, meta } = result;

  const modalOptions = {
    clientes: filters.clientes,
    regions: filters.regions,
    ots: filters.ots,
    cedisNames: filters.cedisList,
  };

  const hasFilters = !!(
    query ||
    filterCliente ||
    filterRegion ||
    filterOt ||
    filterProvider ||
    filterCedis ||
    filterPlaca ||
    filterActivation ||
    filterStatus
  );

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <CarriersHeader options={modalOptions} />

      <div className="min-h-0 flex-1 overflow-auto">
        <div className="mx-auto max-w-screen-2xl p-6">

          <T3bAlert
            pendingRegistration={t3b.pendingRegistration}
            incompleteUnits={t3b.incompleteUnits}
            options={modalOptions}
          />

          <CarriersStatusStrip
            hasFilters={hasFilters}
            unitsWithSpecialValues={overview.unitsWithSpecialValues}
          />

          <CarriersKpiGrid overview={overview} />

          <CarriersFilterBar
            q={query}
            placa={filterPlaca}
            cedisName={filterCedis}
            cliente={filterCliente}
            region={filterRegion}
            ot={filterOt}
            provider={filterProvider}
            activation={filterActivation}
            status={filterStatus}
            pageSizeNum={pageSizeNum}
            hasFilters={hasFilters}
            cedisList={filters.cedisList}
            clientes={filters.clientes}
            regions={filters.regions}
            ots={filters.ots}
          />

          <CarriersTable data={data} hasFilters={hasFilters} options={modalOptions} />

          <CarriersPaginationControls
            page={meta.page}
            pageSize={meta.pageSize}
            totalPages={meta.totalPages}
            totalCount={meta.total}
            q={query}
            cliente={filterCliente}
            region={filterRegion}
            ot={filterOt}
            provider={filterProvider}
            cedisName={filterCedis}
            placa={filterPlaca}
            activation={filterActivation}
            status={filterStatus}
          />

        </div>
      </div>
    </div>
  );
}
