import { VALID_PAGE_SIZES } from '@/server/carriers/queries';
import type { CarrierStatusFilter } from '../utils/search-params';

interface Props {
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  q?: string;
  cliente?: string;
  region?: string;
  ot?: string;
  provider?: string;
  cedisName?: string;
  placa?: string;
  activation?: 'pending';
  status?: CarrierStatusFilter;
}

function buildHref(params: Omit<Props, 'totalPages' | 'totalCount'> & { page: number }): string {
  const p = new URLSearchParams();
  if (params.q) p.set('q', params.q);
  if (params.cliente) p.set('cliente', params.cliente);
  if (params.region) p.set('region', params.region);
  if (params.ot) p.set('ot', params.ot);
  if (params.provider) p.set('provider', params.provider);
  if (params.cedisName) p.set('cedisName', params.cedisName);
  if (params.placa) p.set('placa', params.placa);
  if (params.activation) p.set('activation', params.activation);
  if (params.status) p.set('status', params.status);
  if (params.pageSize !== 20) p.set('pageSize', String(params.pageSize));
  if (params.page > 1) p.set('page', String(params.page));
  return `/carriers?${p.toString()}`;
}

export function CarriersPaginationControls({
  page, pageSize, totalPages, totalCount, q, cliente, region, ot, provider, cedisName, placa, activation, status,
}: Props) {
  if (totalCount === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);
  const base = { q, cliente, region, ot, provider, cedisName, placa, activation, status };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-1 mt-2">
      <p className="text-xs text-gray-400">
        Mostrando{' '}
        <span className="font-medium text-gray-600">
          {from.toLocaleString('es-MX')}–{to.toLocaleString('es-MX')}
        </span>{' '}
        de{' '}
        <span className="font-medium text-gray-600">{totalCount.toLocaleString('es-MX')}</span>
      </p>

      <div className="flex items-center gap-4">
        <div className="flex items-center gap-1.5">
          <span className="text-xs text-gray-400">Por página:</span>
          {VALID_PAGE_SIZES.map((size) => (
            <a
              key={size}
              href={buildHref({ ...base, pageSize: size, page: 1 })}
              className={`px-2 py-0.5 text-xs rounded transition-colors ${
                size === pageSize
                  ? 'bg-brand-primary text-white font-semibold'
                  : 'text-gray-500 hover:text-brand-primary'
              }`}
            >
              {size}
            </a>
          ))}
        </div>

        <div className="flex items-center gap-2">
          {page > 1 ? (
            <a
              href={buildHref({ ...base, pageSize, page: page - 1 })}
              className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg text-gray-600 hover:border-brand-primary hover:text-brand-primary transition-colors"
            >
              ← Anterior
            </a>
          ) : (
            <span className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-100 rounded-lg text-gray-300 select-none">
              ← Anterior
            </span>
          )}

          <span className="text-xs text-gray-400 tabular-nums">
            Página{' '}
            <span className="font-medium text-gray-700">{page}</span>
            {' '}de{' '}
            <span className="font-medium text-gray-700">{totalPages}</span>
          </span>

          {page < totalPages ? (
            <a
              href={buildHref({ ...base, pageSize, page: page + 1 })}
              className="px-3 py-1.5 text-xs bg-white border border-gray-200 rounded-lg text-gray-600 hover:border-brand-primary hover:text-brand-primary transition-colors"
            >
              Siguiente →
            </a>
          ) : (
            <span className="px-3 py-1.5 text-xs bg-gray-50 border border-gray-100 rounded-lg text-gray-300 select-none">
              Siguiente →
            </span>
          )}
        </div>
      </div>
    </div>
  );
}
