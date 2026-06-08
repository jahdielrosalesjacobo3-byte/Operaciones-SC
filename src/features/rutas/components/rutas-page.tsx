import type { RouteDashboardResult, ServiceFilter, MaintenanceTypeFilter } from '@/server/routes/queries';
import { YearToggle } from '@/components/YearToggle';
import { PageHeader } from '@/shared/components/page-header';
import { RutasFilterBar } from './filter-bar';
import { RutasMonthlyTable } from './rutas-monthly-table';
import { RutasCedisRanking } from './rutas-cedis-ranking';
import { RutasTable } from './rutas-table';
import { RutasKpis } from './rutas-kpis';

const SERVICE_LABELS: Record<ServiceFilter, string> = {
  both: 'Mantenimientos e Instalaciones',
  maintenance: 'Solo Mantenimientos',
  installation: 'Solo Instalaciones',
};

interface RutasPageProps {
  data: RouteDashboardResult;
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
  filtersActive: boolean;
}

export function RutasPage({ data, service, maintenanceType, filtersActive }: RutasPageProps) {

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Recorridos estimados"
        subtitle={`${data.year} · ${SERVICE_LABELS[service]} · Origen/destino: SecureCorp`}
        actions={
          <YearToggle
            currentYear={data.year}
            basePath="/rutas"
            otherParams={{
              ...(service !== 'both' ? { service } : {}),
              ...(maintenanceType !== 'all' ? { maintenanceType } : {}),
            }}
          />
        }
      />
      <div className="min-h-0 flex-1 overflow-auto">
        <div className="max-w-screen-2xl mx-auto p-6 lg:p-8">

        <RutasFilterBar
          year={data.year}
          service={service}
          maintenanceType={maintenanceType}
          availableYears={data.availableYears}
          filtersActive={filtersActive}
        />

        <RutasKpis summary={data.summary} />

        {/* Disclaimer */}
        <div className="bg-gray-50 border border-gray-200 rounded-xl px-4 py-3 mb-6">
          <p className="text-xs text-gray-500">
            <span className="font-semibold">Nota metodológica:</span>{' '}
            Ruta estimada con heurística de cercanía (nearest-neighbor); no representa el orden real de visita.
            Distancia vial = distancia haversine × 1.3. Velocidad promedio asumida: 55 km/h.
            Cada ruta parte y regresa a SecureCorp.
          </p>
        </div>

        {/* Monthly summary */}
        <RutasMonthlyTable rows={data.monthlySummary} />

        <RutasCedisRanking
          items={data.cedisRanking}
          skippedCedis={data.skippedCedis}
          year={data.year}
          service={service}
          maintenanceType={maintenanceType}
        />

        <RutasTable routes={data.routes} year={data.year} />

        </div>
      </div>
    </div>
  );
}
