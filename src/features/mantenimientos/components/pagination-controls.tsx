import { VALID_PAGE_SIZES } from '@/server/maintenance/queries';

interface Props {
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  year: number;
  q?: string;
  tipo?: string;
  cedis?: string;
  placa?: string;
  desde?: string;
  hasta?: string;
  reincidencias?: boolean;
}

function buildHref(params: Omit<Props, 'totalPages' | 'totalCount'> & { page: number }): string {
  const p = new URLSearchParams();
  p.set('year', String(params.year));
  if (params.q) p.set('q', params.q);
  if (params.tipo) p.set('tipo', params.tipo);
  if (params.cedis) p.set('cedis', params.cedis);
  if (params.placa) p.set('placa', params.placa);
  if (params.desde) p.set('desde', params.desde);
  if (params.hasta) p.set('hasta', params.hasta);
  if (params.reincidencias) p.set('reincidencias', 'true');
  if (params.pageSize !== 20) p.set('pageSize', String(params.pageSize));
  if (params.page > 1) p.set('page', String(params.page));
  return `/mantenimientos?${p.toString()}`;
}

export function MantenimientosPaginationControls({
  page, pageSize, totalPages, totalCount, year, q, tipo, cedis, placa, desde, hasta, reincidencias,
}: Props) {
  if (totalCount === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);
  const base = { year, q, tipo, cedis, placa, desde, hasta, reincidencias };

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 py-3 px-1 mt-2">
      {/* Conteo */}
      <p className="text-xs text-gray-400">
        Mostrando{' '}
        <span className="font-medium text-gray-600">
          {from.toLocaleString('es-MX')}–{to.toLocaleString('es-MX')}
        </span>{' '}
        de{' '}
        <span className="font-medium text-gray-600">{totalCount.toLocaleString('es-MX')}</span>
      </p>

      <div className="flex items-center gap-4">
        {/* Selector de pageSize */}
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

        {/* Controles de página */}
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
