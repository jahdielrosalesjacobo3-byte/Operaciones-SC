import type { CarriersOverview } from '@/server/carriers/queries';

const PROVIDERS = ['altan', 'globalstar', 'multicarrier', 'orion'] as const;

const PROVIDER_META: Record<
  string,
  { label: string; top: string; text: string }
> = {
  altan:        { label: 'Altan',       top: 'border-t-blue-500',    text: 'text-blue-600'    },
  globalstar:   { label: 'Globalstar',  top: 'border-t-emerald-500', text: 'text-emerald-600' },
  multicarrier: { label: 'Multicarrier',top: 'border-t-slate-400',   text: 'text-slate-600'   },
  orion:        { label: 'Orion',       top: 'border-t-amber-500',   text: 'text-amber-600'   },
};

function n(v: number) {
  return v.toLocaleString('es-MX');
}

interface CarriersKpiGridProps {
  overview: CarriersOverview;
}

export function CarriersKpiGrid({ overview }: CarriersKpiGridProps) {
  return (
    <div className="mb-4 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-8">
      <div className="rounded-xl border border-gray-200 border-t-4 border-t-brand-primary bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Unidades
        </p>
        <p className="font-heading text-2xl font-bold tabular-nums text-brand-primary">
          {n(overview.totalUnits)}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 border-t-4 border-t-slate-400 bg-white p-4 shadow-sm">
        <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Credenciales
        </p>
        <p className="font-heading text-2xl font-bold tabular-nums text-slate-600">
          {n(overview.totalCredentials)}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 border-t-4 border-t-blue-500 bg-white p-4 shadow-sm">
        <p className="mb-2 leading-tight text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          Con placa
        </p>
        <p className="font-heading text-2xl font-bold tabular-nums text-blue-600">
          {n(overview.unitsWithPlaca)}
        </p>
      </div>

      <div className="rounded-xl border border-gray-200 border-t-4 border-t-slate-400 bg-white p-4 shadow-sm">
        <p className="mb-1.5 leading-tight text-[11px] font-semibold uppercase tracking-wider text-gray-400">
          CEDIS mapeados
        </p>
        <p className="font-heading text-2xl font-bold tabular-nums text-slate-600">
          {n(overview.unitsWithCedis)}
        </p>
        {overview.unitsWithCedis === 0 && (
          <p className="mt-1 text-[10px] font-medium text-amber-500">
            Sin mapeo configurado
          </p>
        )}
      </div>

      {PROVIDERS.map((prov) => {
        const { label, top, text } = PROVIDER_META[prov];
        return (
          <div
            key={prov}
            className={`rounded-xl border border-gray-200 border-t-4 ${top} bg-white p-4 shadow-sm`}
          >
            <p className="mb-2 leading-tight text-[11px] font-semibold uppercase tracking-wider text-gray-400">
              {label}
            </p>
            <p className={`font-heading text-2xl font-bold tabular-nums ${text}`}>
              {n(overview.byProvider[prov] ?? 0)}
            </p>
          </div>
        );
      })}
    </div>
  );
}
