import type { ServiceFilter, MaintenanceTypeFilter } from '@/server/routes/queries';

interface RutasFilterBarProps {
  year: number;
  service: ServiceFilter;
  maintenanceType: MaintenanceTypeFilter;
  availableYears: number[];
  filtersActive: boolean;
}

export function RutasFilterBar({
  year,
  service,
  maintenanceType,
  availableYears,
  filtersActive,
}: RutasFilterBarProps) {
  return (
      <div className="bg-white border border-gray-200 rounded-xl shadow-sm p-4 mb-6">
        <form method="GET" action="/rutas" className="flex flex-wrap items-end gap-3">

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Año</label>
            <select
              name="year"
              defaultValue={year}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 min-w-[80px] cursor-pointer"
            >
              {availableYears.map((y) => (
                <option key={y} value={y}>{y}</option>
              ))}
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Servicio</label>
            <select
              name="service"
              defaultValue={service}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 min-w-[220px] cursor-pointer"
            >
              <option value="both">Mantenimientos e Instalaciones</option>
              <option value="maintenance">Solo Mantenimientos</option>
              <option value="installation">Solo Instalaciones</option>
            </select>
          </div>

          <div className="flex flex-col gap-1">
            <label className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Tipo mantenimiento</label>
            <select
              name="maintenanceType"
              defaultValue={maintenanceType}
              className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 min-w-[170px] cursor-pointer"
            >
              <option value="all">Todos los tipos</option>
              <option value="preventive">Solo Preventivos</option>
              <option value="corrective">Solo Correctivos</option>
            </select>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="submit"
              className="px-5 py-2 text-sm font-semibold bg-brand-primary text-white rounded-lg hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
            >
              Aplicar
            </button>
            {filtersActive && (
              <a
                href="/rutas"
                className="px-4 py-2 text-sm font-medium text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
              >
                Limpiar
              </a>
            )}
          </div>

        </form>
      </div>
  );
}
