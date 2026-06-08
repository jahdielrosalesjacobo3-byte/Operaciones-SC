import { VALID_PAGE_SIZES } from '@/shared/utils/pagination';
import type { ValidationView, ValidationService } from '../types';

interface Props {
  view: ValidationView;
  page: number;
  pageSize: number;
  totalPages: number;
  totalCount: number;
  q?: string;
  servicio?: ValidationService;
  tecnico?: string;
  unidad?: string;
  ticket?: string;
  year?: number;
  desde?: string;
  hasta?: string;
}

function buildHref(params: Omit<Props, 'totalPages' | 'totalCount'>): string {
  const p = new URLSearchParams();
  // Estos controles solo se renderizan en la sección historial; sin esto,
  // navegar de página regresaba a la sección default (captura).
  p.set('section', 'historial');
  p.set('view', params.view);
  if (params.q) p.set('q', params.q);
  if (params.servicio) p.set('servicio', params.servicio);
  if (params.tecnico) p.set('tecnico', params.tecnico);
  if (params.unidad) p.set('unidad', params.unidad);
  if (params.ticket) p.set('ticket', params.ticket);
  if (params.year) p.set('year', String(params.year));
  if (params.desde) p.set('desde', params.desde);
  if (params.hasta) p.set('hasta', params.hasta);
  if (params.pageSize !== 20) p.set('pageSize', String(params.pageSize));
  if (params.page > 1) p.set('page', String(params.page));
  return `/validacion?${p.toString()}`;
}

export function ValidacionPaginationControls({
  view,
  page,
  pageSize,
  totalPages,
  totalCount,
  q,
  servicio,
  tecnico,
  unidad,
  ticket,
  year,
  desde,
  hasta,
}: Props) {
  if (totalCount === 0) return null;

  const from = (page - 1) * pageSize + 1;
  const to = Math.min(page * pageSize, totalCount);
  const base = { view, q, servicio, tecnico, unidad, ticket, year, desde, hasta };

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
            Página <span className="font-medium text-gray-700">{page}</span>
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
