import type { CarrierUnitRow } from '@/server/carriers/queries';
import { CarrierRowActions } from './carrier-row-actions';
import { CredentialBadge, PROVIDERS, SPECIAL } from './credential-badge';
import type { CarrierModalOptions } from './carrier-unit-modal';

type Status = 'completa' | 'pendiente' | 'incompleta';

function deriveStatus(credMap: Record<string, string | null>): Status {
  if (Object.values(credMap).some((v) => v != null && SPECIAL.has(v))) {
    return 'pendiente';
  }
  const real = (p: string) => {
    const v = credMap[p];
    return v != null && !SPECIAL.has(v);
  };
  if (real('altan') && real('globalstar') && (real('orion') || real('multicarrier'))) {
    return 'completa';
  }
  return 'incompleta';
}

const STATUS_STYLE: Record<Status, string> = {
  completa: 'border-emerald-200 bg-emerald-50 text-emerald-700',
  pendiente: 'border-amber-200 bg-amber-50 text-amber-700',
  incompleta: 'border-red-200 bg-red-50 text-red-600',
};

const STATUS_LABEL: Record<Status, string> = {
  completa: 'Completa',
  pendiente: 'Pendiente',
  incompleta: 'Incompleta',
};

interface CarriersTableProps {
  data: CarrierUnitRow[];
  hasFilters: boolean;
  options?: CarrierModalOptions;
}

export function CarriersTable({ data, hasFilters, options }: CarriersTableProps) {
  if (data.length === 0) {
    return (
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="py-16 text-center">
          <p className="text-sm font-medium text-gray-500">
            {hasFilters
              ? 'Sin resultados para los filtros aplicados.'
              : 'No hay unidades registradas.'}
          </p>
          {hasFilters && (
            <a
              href="/carriers"
              className="mt-2 inline-block cursor-pointer text-xs text-brand-primary hover:underline"
            >
              Limpiar filtros
            </a>
          )}
        </div>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="whitespace-nowrap py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Unidad
              </th>
              <th className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Placa
              </th>
              <th
                className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400"
                title="Completa = ALTAN + GLOBALSTAR + (ORION o MULTI) con valores reales · Pendiente = alguna credencial tiene valor especial (Pendiente / NO TIENE / x instalar) · Incompleta = faltan credenciales"
              >
                Estado
                <span className="ml-1 text-[9px] text-gray-300" aria-hidden="true">?</span>
              </th>
              <th className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                Credenciales
              </th>
              <th className="py-3 px-4 text-left text-[11px] font-semibold uppercase tracking-wide text-gray-400">
                CEDIS
              </th>
              <th className="w-[72px] py-3 px-3 text-[11px] font-semibold uppercase tracking-wide text-gray-400" />
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {data.map((unit) => {
              const credMap: Record<string, string | null> = {};
              for (const c of unit.credentials) credMap[c.provider] = c.identifierValue;
              const status = deriveStatus(credMap);

              return (
                <tr
                  key={unit.id}
                  className="transition-colors duration-150 hover:bg-gray-50"
                >
                  {/* Unidad + metadata secundaria */}
                  <td className="py-2.5 px-4">
                    <p
                      className="max-w-[180px] truncate font-mono text-xs text-gray-800"
                      title={unit.idUnidad}
                    >
                      {unit.idUnidad}
                    </p>
                    <p className="mt-0.5 leading-tight text-[10px] text-gray-400">
                      {[unit.cliente, unit.region, unit.ot].filter(Boolean).join(' · ') || '—'}
                    </p>
                  </td>

                  {/* Placa badge */}
                  <td className="whitespace-nowrap py-2.5 px-4">
                    {unit.placa ? (
                      <a
                        href={`/mantenimientos?placa=${encodeURIComponent(unit.placa)}`}
                        className="inline-flex cursor-pointer items-center rounded-md border border-brand-primary/20 bg-brand-primary/5 px-2 py-0.5 font-mono text-xs font-bold text-brand-primary transition-colors hover:bg-brand-primary/10"
                        title="Ver mantenimientos"
                      >
                        {unit.placa}
                      </a>
                    ) : (
                      <span className="text-gray-300">—</span>
                    )}
                  </td>

                  {/* Estado derivado (solo presentación) */}
                  <td className="whitespace-nowrap py-2.5 px-4">
                    <span
                      className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${STATUS_STYLE[status]}`}
                    >
                      {STATUS_LABEL[status]}
                    </span>
                  </td>

                  {/* Credenciales agrupadas en una columna */}
                  <td className="py-2.5 px-4">
                    <div className="flex flex-wrap gap-1">
                      {PROVIDERS.map((prov) => (
                        <CredentialBadge
                          key={prov}
                          provider={prov}
                          value={credMap[prov] ?? null}
                        />
                      ))}
                    </div>
                  </td>

                  {/* CEDIS discreto */}
                  <td className="whitespace-nowrap py-2.5 px-4 text-xs">
                    {unit.cedisName ? (
                      <span className="text-gray-700">{unit.cedisName}</span>
                    ) : (
                      <span
                        className="text-[10px] text-gray-300"
                        title={`Región sin mapeo: ${unit.region ?? 'desconocida'}`}
                      >
                        —
                      </span>
                    )}
                  </td>

                  {/* Acciones */}
                  <td className="py-2 px-2">
                    <CarrierRowActions
                      options={options}
                      unit={{
                        id: unit.id,
                        idUnidad: unit.idUnidad,
                        cliente: unit.cliente,
                        region: unit.region,
                        ot: unit.ot,
                        placa: unit.placa,
                        cedisName: unit.cedisName,
                        credentials: unit.credentials,
                      }}
                    />
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
