import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getVehicleActivitySummary } from '@/server/vehicle/queries';
import { prisma } from '@/lib/prisma';
import { Card } from '@/components/Card';
import { KpiCard } from '@/shared/components/kpi-card';
import { EmptyState } from '@/shared/components/empty-state';
import { StatusBadge } from '@/shared/ui/status-badge';

function fmt(date: Date): string {
  return date.toLocaleDateString('es-MX', { day: 'numeric', month: 'short', year: 'numeric' });
}

function daysAgo(date: Date | null): string {
  if (!date) return '—';
  const diff = Math.floor((Date.now() - date.getTime()) / 86_400_000);
  if (diff === 0) return 'Hoy';
  if (diff === 1) return 'Ayer';
  if (diff < 7) return `Hace ${diff} días`;
  const weeks = Math.floor(diff / 7);
  if (weeks < 5) return weeks === 1 ? 'Hace 1 semana' : `Hace ${weeks} semanas`;
  const months = Math.floor(diff / 30);
  if (months < 12) return months === 1 ? 'Hace 1 mes' : `Hace ${months} meses`;
  const years = Math.floor(diff / 365);
  return years === 1 ? 'Hace 1 año' : `Hace ${years} años`;
}

export default async function VehiculoPlacaPage({
  params,
}: {
  params: Promise<{ placa: string }>;
}) {
  const { placa: rawPlaca } = await params;
  const placa = decodeURIComponent(rawPlaca);
  const placaUpper = placa.trim().toUpperCase();

  let vehicle: { id: number; plate: string | null; name: string; active: boolean } | null = null;
  let activity: Awaited<ReturnType<typeof getVehicleActivitySummary>>;
  try {
    [vehicle, activity] = await Promise.all([
      prisma.vehicle.findFirst({
        where: { plate: placaUpper },
        select: { id: true, plate: true, name: true, active: true },
      }),
      getVehicleActivitySummary(placa),
    ]);
  } catch {
    return (
      <div className="flex-1 overflow-auto bg-brand-bg">
        <div className="p-6 lg:p-8">
          <h1 className="text-2xl font-bold text-brand-text mb-4">Unidad {placa}</h1>
          <p className="text-red-600 text-sm">Error al cargar los datos. Intenta nuevamente.</p>
        </div>
      </div>
    );
  }

  const hasActivity =
    activity.maintenanceCount > 0 ||
    activity.installationCount > 0 ||
    activity.validationCount > 0;

  if (!vehicle && !hasActivity) notFound();

  const displayName = vehicle?.name && vehicle.name !== placaUpper ? vehicle.name : null;
  const isActive = vehicle?.active ?? true;
  const isLegacy = !vehicle;

  const maintHref = activity.maintenanceCount > 0
    ? `/mantenimientos?placa=${encodeURIComponent(placaUpper)}`
    : undefined;
  const instHref = activity.installationCount > 0
    ? `/instalaciones?q=${encodeURIComponent(placaUpper)}`
    : undefined;
  const valHref = activity.validationCount > 0
    ? `/validacion?section=historial&unidad=${encodeURIComponent(placaUpper)}`
    : undefined;

  return (
    <div className="flex-1 overflow-auto bg-brand-bg">
      <div className="p-6 lg:p-8 max-w-6xl">

        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs text-gray-500 mb-4">
          <Link href="/vehiculos" className="hover:text-gray-700 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary rounded">Vehículos</Link>
          <span>/</span>
          <span className="text-gray-900 font-medium">{placaUpper}</span>
        </div>

        {/* Header */}
        <div className="mb-6">
          <div className="flex items-center gap-2 flex-wrap">
            <h1 className="text-2xl font-bold text-brand-text font-mono">{placaUpper}</h1>
            <StatusBadge
              status={isActive ? 'Activo' : 'Inactivo'}
              variant={isActive ? 'active' : 'inactive'}
            />
            {isLegacy && (
              <StatusBadge status="Solo historial" variant="legacy" />
            )}
          </div>
          {displayName && (
            <p className="text-sm text-gray-500 mt-1">{displayName}</p>
          )}
        </div>

        {/* KPI cards */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-6">
          <KpiCard
            label="Mantenimientos"
            value={activity.maintenanceCount}
            sub={daysAgo(activity.lastMaintenanceDate)}
            size="large"
            href={maintHref}
            aria-label={maintHref ? 'Ver mantenimientos de esta unidad' : undefined}
          />
          <KpiCard
            label="Instalaciones"
            value={activity.installationCount}
            sub={daysAgo(activity.lastInstallationDate)}
            size="large"
            href={instHref}
            aria-label={instHref ? 'Ver instalaciones de esta unidad' : undefined}
          />
          <KpiCard
            label="Validaciones"
            value={activity.validationCount}
            sub={daysAgo(activity.lastValidationDate)}
            size="large"
            href={valHref}
            aria-label={valHref ? 'Ver validaciones de esta unidad' : undefined}
          />
          <KpiCard
            label="Última actividad"
            value={activity.lastActivityDate ? fmt(activity.lastActivityDate) : '—'}
            sub={daysAgo(activity.lastActivityDate)}
            size="large"
          />
        </div>

        {/* CEDIS + Regiones */}
        {(activity.cedisSeen.length > 0 || activity.regionsSeen.length > 0) && (
          <div className="flex flex-wrap gap-6 mb-6">
            {activity.cedisSeen.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1.5">CEDIS vistos</p>
                <div className="flex flex-wrap gap-1.5">
                  {activity.cedisSeen.map((c) => (
                    <span key={c} className="text-xs font-medium px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-100">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            )}
            {activity.regionsSeen.length > 0 && (
              <div>
                <p className="text-[10px] font-semibold uppercase tracking-wide text-gray-400 mb-1.5">Regiones vistas</p>
                <div className="flex flex-wrap gap-1.5">
                  {activity.regionsSeen.map((r) => (
                    <span key={r} className="text-xs font-medium px-2 py-0.5 rounded-full bg-violet-50 text-violet-700 border border-violet-100">
                      {r}
                    </span>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {/* Activity blocks */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 mb-4">

          {/* Recent maintenance */}
          <Card>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Últimos mantenimientos</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{activity.maintenanceCount} total</span>
                {maintHref && (
                  <Link href={maintHref} className="text-xs font-medium text-brand-primary hover:underline">
                    Ver todos →
                  </Link>
                )}
              </div>
            </div>
            {activity.recentMaintenance.length === 0 ? (
              <EmptyState compact title="Sin mantenimientos registrados." />
            ) : (
              <ul className="divide-y divide-gray-50">
                {activity.recentMaintenance.map((m) => (
                  <li key={m.id} className="px-4 py-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800 truncate">{m.actividad}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {m.cedis}
                        {m.numOdt ? <> · <span className="font-mono">ODS {m.numOdt}</span></> : null}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 whitespace-nowrap shrink-0">{fmt(m.fecha)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          {/* Recent installations */}
          <Card>
            <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
              <h2 className="text-sm font-semibold text-gray-900">Últimas instalaciones</h2>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{activity.installationCount} total</span>
                {instHref && (
                  <Link href={instHref} className="text-xs font-medium text-brand-primary hover:underline">
                    Ver todos →
                  </Link>
                )}
              </div>
            </div>
            {activity.recentInstallations.length === 0 ? (
              <EmptyState compact title="Sin instalaciones registradas." />
            ) : (
              <ul className="divide-y divide-gray-50">
                {activity.recentInstallations.map((i) => (
                  <li key={i.id} className="px-4 py-3 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm text-gray-800 truncate">{i.actividad}</p>
                      <p className="text-[10px] text-gray-400 mt-0.5">
                        {i.cedis}
                        {i.tipo ? ` · ${i.tipo}` : ''}
                        {i.ticket ? <> · <span className="font-mono">#{i.ticket}</span></> : null}
                      </p>
                    </div>
                    <p className="text-xs text-gray-400 whitespace-nowrap shrink-0">{fmt(i.fecha)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Card>

        </div>

        {/* Recent validations */}
        <Card>
          <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100">
            <h2 className="text-sm font-semibold text-gray-900">Últimas validaciones</h2>
            <div className="flex items-center gap-3">
              <span className="text-xs text-gray-400">{activity.validationCount} total</span>
              {valHref && (
                <Link href={valHref} className="text-xs font-medium text-brand-primary hover:underline">
                  Ver todas →
                </Link>
              )}
            </div>
          </div>
          {activity.recentValidations.length === 0 ? (
            <EmptyState compact title="Sin validaciones registradas." />
          ) : (
            <ul className="divide-y divide-gray-50">
              {activity.recentValidations.map((v) => (
                <li key={v.id} className="px-4 py-3 flex items-start justify-between gap-2">
                  <div className="min-w-0 flex items-center gap-2 flex-wrap">
                    <StatusBadge
                      status={v.tipo === 'instalacion' ? 'Inventario' : 'Estado Op.'}
                      variant={v.tipo === 'instalacion' ? 'info' : 'neutral'}
                    />
                    {v.region && (
                      <span className="text-[10px] text-gray-400">{v.region}</span>
                    )}
                    {v.tecnico && (
                      <span className="text-[10px] text-gray-400">{v.tecnico}</span>
                    )}
                    {v.servicio && (
                      <span className="text-[10px] font-mono text-gray-400">{v.servicio}</span>
                    )}
                  </div>
                  <p className="text-xs text-gray-400 whitespace-nowrap shrink-0">{fmt(v.fecha)}</p>
                </li>
              ))}
            </ul>
          )}
        </Card>

        {/* Deuda: timeline unificado cross-módulo — diferido, ver DESIGN_FOUNDATIONS Appendix G */}

      </div>
    </div>
  );
}
