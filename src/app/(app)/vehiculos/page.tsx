import Link from 'next/link';
import { getVehiclesCatalog } from '@/server/vehicle/queries';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/Card';
import { EmptyState } from '@/shared/components/empty-state';
import { StatusBadge } from '@/shared/ui/status-badge';

export default async function VehiculosPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q: rawQ } = await searchParams;
  const q = rawQ?.trim() || undefined;

  let vehicles: { id: number; plate: string; name: string; active: boolean }[] = [];
  let totalCount = 0;
  try {
    [vehicles, totalCount] = await Promise.all([
      getVehiclesCatalog({ q }),
      prisma.vehicle.count({ where: { plate: { not: '' } } }),
    ]);
  } catch {
    return (
      <div className="flex-1 overflow-auto bg-brand-bg">
        <div className="p-6 lg:p-8">
          <h1 className="text-2xl font-bold text-brand-text font-heading mb-6">Vehículos</h1>
          <p className="text-red-600 text-sm">Error al cargar los datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const subtitle = q
    ? `${vehicles.length} resultado${vehicles.length !== 1 ? 's' : ''} · ${totalCount} en catálogo`
    : `${totalCount} en catálogo`;

  return (
    <div className="flex-1 overflow-auto bg-brand-bg">
      <div className="p-6 lg:p-8">

        {/* Header */}
        <div className="mb-5">
          <h1 className="text-2xl font-bold text-brand-text font-heading">Vehículos</h1>
          <p className="text-sm text-gray-500 mt-1">{subtitle}</p>
        </div>

        {/* Search bar */}
        <div className="mb-4">
          <form method="GET" action="/vehiculos" className="flex items-center gap-2">
            <input
              type="search"
              name="q"
              aria-label="Buscar vehículos por placa o nombre"
              defaultValue={q ?? ''}
              placeholder="Buscar por placa o nombre…"
              className="h-9 w-72 rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary"
            />
            <button
              type="submit"
              className="h-9 rounded-lg bg-brand-primary px-4 text-xs text-white hover:bg-brand-secondary transition-colors"
            >
              Buscar
            </button>
            {q && (
              <Link
                href="/vehiculos"
                className="h-9 flex items-center rounded-lg border border-gray-200 bg-white px-3 text-xs text-gray-500 hover:border-gray-300 hover:text-gray-700 transition-colors"
              >
                Limpiar
              </Link>
            )}
          </form>

          {/* Active chip */}
          {q && (
            <div className="mt-2 flex items-center gap-1.5">
              <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-300">Activos:</span>
              <Link
                href="/vehiculos"
                className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 hover:bg-slate-200 transition-colors"
              >
                {`"${q.length > 28 ? q.slice(0, 28) + '…' : q}"`}
                <span aria-hidden="true" className="text-gray-400">×</span>
              </Link>
            </div>
          )}
        </div>

        {/* Table */}
        <Card>
          {vehicles.length === 0 ? (
            q ? (
              <EmptyState
                title="Sin resultados para la búsqueda."
                description="Prueba con otra placa o limpia la búsqueda."
                actionLabel="Limpiar búsqueda"
                actionHref="/vehiculos"
              />
            ) : (
              <EmptyState
                title="No hay vehículos en catálogo."
                description="Ejecuta el seed de Vehicle o revisa la fuente canónica."
              />
            )
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead className="bg-gray-50">
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Placa</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Nombre</th>
                    <th className="text-left py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Estado</th>
                    <th className="text-right py-3 px-4 text-xs font-semibold text-gray-500 uppercase tracking-wide">Detalle</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {vehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-gray-50/60 transition-colors duration-100">
                      <td className="py-2.5 px-4 text-sm font-mono font-bold text-brand-text">{v.plate}</td>
                      <td className="py-2.5 px-4 text-sm text-gray-500">
                        {v.name !== v.plate ? v.name : '—'}
                      </td>
                      <td className="py-2.5 px-4">
                        <StatusBadge
                          status={v.active ? 'Activo' : 'Inactivo'}
                          variant={v.active ? 'active' : 'inactive'}
                        />
                      </td>
                      <td className="py-2.5 px-4 text-right">
                        <Link
                          href={`/vehiculos/${encodeURIComponent(v.plate)}`}
                          className="text-xs font-medium text-brand-primary hover:text-brand-secondary hover:underline"
                        >
                          Ver 360° →
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Card>

        {/* Pagination deferred — 630 rows load acceptably; add page/pageSize when >1000 or perf degrades */}
      </div>
    </div>
  );
}
