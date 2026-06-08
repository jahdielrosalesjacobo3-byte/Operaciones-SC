import { VALID_PAGE_SIZES } from '@/shared/utils/pagination';
import { TechnicianPaginationMeta } from '@/server/technicians/queries';

interface Props {
  meta: TechnicianPaginationMeta;
  q: string | undefined;
}

function buildHref(params: { page: number; pageSize: number; q?: string }): string {
  const p = new URLSearchParams();
  if (params.q) p.set('q', params.q);
  if (params.pageSize !== 20) p.set('pageSize', String(params.pageSize));
  if (params.page > 1) p.set('page', String(params.page));
  return `/tecnicos${p.size > 0 ? `?${p.toString()}` : ''}`;
}

export function TecnicosPaginationControls({ meta, q }: Props) {
  if (meta.totalCount === 0) return null;

  const { page, pageSize, totalCount, totalPages } = meta;
  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);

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
              href={buildHref({ q, pageSize: size, page: 1 })}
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
              href={buildHref({ q, pageSize, page: page - 1 })}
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
              href={buildHref({ q, pageSize, page: page + 1 })}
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
