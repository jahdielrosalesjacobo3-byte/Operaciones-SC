import type {
  MaintenanceTypeFilter,
  ServiceFilter,
} from '@/server/domain/maintenance';

interface CedisFiltersProps {
  year: number;
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
  cedis?: string;
  desde?: string;
  hasta?: string;
  availableYears: number[];
  availableCedis: string[];
  filtersActive: boolean;
}

export function CedisFilters({
  year,
  service,
  maintenanceType,
  cedis,
  desde,
  hasta,
  availableYears,
  availableCedis,
  filtersActive,
}: CedisFiltersProps) {
  return (
    <div className="mb-6 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      <form method="GET" action="/cedis" className="flex flex-wrap items-end gap-3">
        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-year" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Año
          </label>
          <select
            id="cedis-year"
            name="year"
            defaultValue={year}
            className="min-w-[80px] cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            {availableYears.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-service" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Servicio
          </label>
          <select
            id="cedis-service"
            name="service"
            defaultValue={service}
            className="min-w-[220px] cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="both">Mantenimientos e Instalaciones</option>
            <option value="maintenance">Solo Mantenimientos</option>
            <option value="installation">Solo Instalaciones</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-mtype" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Tipo mantenimiento
          </label>
          <select
            id="cedis-mtype"
            name="maintenanceType"
            defaultValue={maintenanceType}
            className="min-w-[170px] cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="all">Todos los tipos</option>
            <option value="preventive">Solo Preventivos</option>
            <option value="corrective">Solo Correctivos</option>
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-cedis" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            CEDIS
          </label>
          <select
            id="cedis-cedis"
            name="cedis"
            defaultValue={cedis ?? ''}
            className="min-w-[190px] cursor-pointer rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          >
            <option value="">Todos los CEDIS</option>
            {availableCedis.map((item) => (
              <option key={item} value={item}>
                {item}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-desde" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Desde
          </label>
          <input
            id="cedis-desde"
            type="date"
            name="desde"
            defaultValue={desde ?? ''}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="cedis-hasta" className="text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            Hasta
          </label>
          <input
            id="cedis-hasta"
            type="date"
            name="hasta"
            defaultValue={hasta ?? ''}
            className="rounded-lg border border-gray-200 bg-white px-3 py-2 text-sm text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30"
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="submit"
            className="cursor-pointer rounded-lg bg-brand-primary px-5 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-brand-secondary"
          >
            Aplicar
          </button>
          {filtersActive && (
            <a
              href="/cedis"
              className="rounded-lg px-4 py-2 text-sm font-medium text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-700"
            >
              Limpiar
            </a>
          )}
        </div>
      </form>
    </div>
  );
}
