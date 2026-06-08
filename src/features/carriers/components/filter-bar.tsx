import type { ValidPageSize } from '@/server/carriers/queries';
import type { CarrierStatusFilter } from '../utils/search-params';

interface CarriersFilterBarProps {
  q?: string;
  placa?: string;
  cedisName?: string;
  cliente?: string;
  region?: string;
  ot?: string;
  provider?: string;
  activation?: 'pending';
  status?: CarrierStatusFilter;
  pageSizeNum: ValidPageSize;
  hasFilters: boolean;
  cedisList: string[];
  clientes: string[];
  regions: string[];
  ots: string[];
}

interface ChipParams {
  q?: string;
  placa?: string;
  cedisName?: string;
  cliente?: string;
  region?: string;
  ot?: string;
  provider?: string;
  activation?: 'pending';
  status?: CarrierStatusFilter;
  pageSizeNum: number;
}

function buildChipHref(
  params: ChipParams,
  override: { provider?: string | null } | { status?: CarrierStatusFilter | null } | { activation?: 'pending' | null },
): string {
  const p = new URLSearchParams();
  const provider = 'provider' in override ? (override.provider ?? undefined) : params.provider;
  const status = 'status' in override ? (override.status ?? undefined) : params.status;
  const activation = 'activation' in override ? (override.activation ?? undefined) : params.activation;

  if (params.q) p.set('q', params.q);
  if (params.placa) p.set('placa', params.placa);
  if (params.cedisName) p.set('cedisName', params.cedisName);
  if (params.cliente) p.set('cliente', params.cliente);
  if (params.region) p.set('region', params.region);
  if (params.ot) p.set('ot', params.ot);
  if (provider) p.set('provider', provider);
  if (activation) p.set('activation', activation);
  if (status) p.set('status', status);
  if (params.pageSizeNum !== 20) p.set('pageSize', String(params.pageSizeNum));
  return `/carriers?${p.toString()}`;
}

const PROVIDER_CHIPS = [
  { label: 'Todos', value: null },
  { label: 'ALTAN', value: 'altan' },
  { label: 'GLOBALSTAR', value: 'globalstar' },
  { label: 'MULTICARRIER', value: 'multicarrier' },
  { label: 'ORION', value: 'orion' },
] as const;

const STATUS_CHIPS: { label: string; value: CarrierStatusFilter | null; activeClass: string; inactiveClass: string }[] = [
  {
    label: 'Todos',
    value: null,
    activeClass: 'bg-gray-700 text-white font-semibold',
    inactiveClass: 'border border-gray-200 text-gray-500 hover:border-gray-400 hover:text-gray-700',
  },
  {
    label: 'Pendiente',
    value: 'pending',
    activeClass: 'bg-amber-500 text-white font-semibold',
    inactiveClass: 'border border-gray-200 text-gray-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700',
  },
  {
    label: 'Completa',
    value: 'complete',
    activeClass: 'bg-emerald-600 text-white font-semibold',
    inactiveClass: 'border border-gray-200 text-gray-500 hover:border-emerald-300 hover:bg-emerald-50 hover:text-emerald-700',
  },
  {
    label: 'Incompleta',
    value: 'incomplete',
    activeClass: 'bg-red-500 text-white font-semibold',
    inactiveClass: 'border border-gray-200 text-gray-500 hover:border-red-300 hover:bg-red-50 hover:text-red-600',
  },
];

export function CarriersFilterBar({
  q,
  placa,
  cedisName,
  cliente,
  region,
  ot,
  provider,
  activation,
  status,
  pageSizeNum,
  hasFilters,
  cedisList,
  clientes,
  regions,
  ots,
}: CarriersFilterBarProps) {
  const chipParams: ChipParams = { q, placa, cedisName, cliente, region, ot, provider, activation, status, pageSizeNum };
  const activationActive = activation === 'pending';

  return (
    <div className="mb-4 rounded-xl border border-gray-200 bg-white p-4">
      {/* Form: text/select filters */}
      <form method="GET" action="/carriers" className="flex flex-wrap items-end gap-3">
        {pageSizeNum !== 20 && <input type="hidden" name="pageSize" value={pageSizeNum} />}
        {activationActive && <input type="hidden" name="activation" value="pending" />}
        {provider && <input type="hidden" name="provider" value={provider} />}
        {status && <input type="hidden" name="status" value={status} />}

        <div className="flex flex-col gap-1">
          <label htmlFor="carriers-q" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Buscar</label>
          <input
            id="carriers-q"
            type="text"
            name="q"
            defaultValue={q ?? ''}
            placeholder="Unidad, placa, CEDIS, valor..."
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm w-56 bg-white focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/60"
          />
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="carriers-cedisName" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">CEDIS</label>
          <select
            id="carriers-cedisName"
            name="cedisName"
            defaultValue={cedisName ?? ''}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/60 cursor-pointer"
          >
            <option value="">Todos</option>
            {cedisList.map((c) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        </div>

        {clientes.length > 1 && (
          <div className="flex flex-col gap-1">
            <label htmlFor="carriers-cliente" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Cliente</label>
            <select
              id="carriers-cliente"
              name="cliente"
              defaultValue={cliente ?? ''}
              className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/60 cursor-pointer"
            >
              <option value="">Todos</option>
              {clientes.map((c) => (
                <option key={c} value={c}>{c}</option>
              ))}
            </select>
          </div>
        )}

        <div className="flex flex-col gap-1">
          <label htmlFor="carriers-region" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">Región</label>
          <select
            id="carriers-region"
            name="region"
            defaultValue={region ?? ''}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/60 cursor-pointer"
          >
            <option value="">Todas</option>
            {regions.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </div>

        <div className="flex flex-col gap-1">
          <label htmlFor="carriers-ot" className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider">OT</label>
          <select
            id="carriers-ot"
            name="ot"
            defaultValue={ot ?? ''}
            className="border border-gray-300 rounded-lg px-3 py-1.5 text-sm bg-white focus:outline-none focus:border-brand-primary focus-visible:ring-2 focus-visible:ring-brand-primary/60 cursor-pointer"
          >
            <option value="">Todas</option>
            {ots.map((o) => (
              <option key={o} value={o}>{o}</option>
            ))}
          </select>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="submit"
            className="px-4 py-1.5 text-sm bg-brand-primary text-white rounded-lg hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
          >
            Filtrar
          </button>
          {hasFilters && (
            <a
              href="/carriers"
              className="px-3 py-1.5 text-sm text-gray-500 hover:text-gray-700 cursor-pointer transition-colors"
            >
              Limpiar
            </a>
          )}
        </div>
      </form>

      {/* Quick chips: provider, status, activation */}
      <div className="mt-3 space-y-2">
        {/* Provider chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300 mr-1">Proveedor</span>
          {PROVIDER_CHIPS.map((chip) => {
            const isActive = (chip.value ?? undefined) === (provider ?? undefined);
            return (
              <a
                key={chip.label}
                href={buildChipHref(chipParams, { provider: chip.value })}
                aria-current={isActive ? 'true' : undefined}
                className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 ${
                  isActive
                    ? 'bg-brand-primary text-white font-semibold'
                    : 'border border-gray-200 text-gray-500 hover:border-brand-primary/60 hover:text-brand-primary'
                }`}
              >
                {chip.label}
              </a>
            );
          })}
        </div>

        {/* Status chips */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300 mr-1">Estado</span>
          {STATUS_CHIPS.map((chip) => {
            const isActive = (chip.value ?? undefined) === (status ?? undefined);
            return (
              <a
                key={chip.label}
                href={buildChipHref(chipParams, { status: chip.value })}
                aria-current={isActive ? 'true' : undefined}
                className={`inline-flex items-center rounded-full px-3 py-0.5 text-xs transition-colors duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 ${
                  isActive ? chip.activeClass : chip.inactiveClass
                }`}
              >
                {chip.label}
              </a>
            );
          })}
        </div>

        {/* Activation chip */}
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wider text-gray-300 mr-1">Activación</span>
          {activationActive ? (
            <a
              href={buildChipHref(chipParams, { activation: null })}
              className="inline-flex items-center gap-1.5 rounded-full bg-amber-100 px-3 py-0.5 text-xs font-semibold text-amber-800 hover:bg-amber-200 transition-colors duration-150 cursor-pointer"
              aria-current="true"
            >
              Pendientes activar
              <span aria-hidden="true" className="text-amber-600">×</span>
            </a>
          ) : (
            <a
              href={buildChipHref(chipParams, { activation: 'pending' })}
              className="inline-flex items-center gap-1.5 rounded-full border border-gray-200 px-3 py-0.5 text-xs text-gray-500 hover:border-amber-300 hover:bg-amber-50 hover:text-amber-700 transition-colors duration-150 cursor-pointer"
            >
              Pendientes activar
            </a>
          )}
        </div>
      </div>
    </div>
  );
}
