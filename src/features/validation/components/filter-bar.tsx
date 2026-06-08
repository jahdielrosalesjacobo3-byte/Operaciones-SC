import { VALID_PAGE_SIZES, type ValidPageSize } from '@/shared/utils/pagination';
import type { ValidationView, ValidationService } from '../types';
import { SERVICE_LABELS } from '../types';

interface ValidacionFilterBarProps {
  view: ValidationView;
  q?: string;
  servicio?: ValidationService;
  tecnico?: string;
  unidad?: string;
  ticket?: string;
  year?: number;
  desde?: string;
  hasta?: string;
  pageSizeNum: ValidPageSize;
  hasFilters: boolean;
  tecnicos: string[];
  years: number[];
}

type BaseParams = Omit<ValidacionFilterBarProps, 'hasFilters' | 'tecnicos' | 'years'>;

function buildHref(params: BaseParams): string {
  const p = new URLSearchParams();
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
  if (params.pageSizeNum !== 20) p.set('pageSize', String(params.pageSizeNum));
  return `/validacion?${p.toString()}`;
}

const SERVICE_CHIPS: { label: string; value: ValidationService | null }[] = [
  { label: 'Todos', value: null },
  { label: SERVICE_LABELS.instalacion, value: 'instalacion' },
  { label: SERVICE_LABELS.correctivo, value: 'correctivo' },
  { label: SERVICE_LABELS.preventivo, value: 'preventivo' },
];

function ActiveChip({ label, href }: { label: string; href: string }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-medium text-gray-600 hover:bg-slate-200 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary"
    >
      {label}
      <span aria-hidden="true" className="text-gray-400">×</span>
    </a>
  );
}

export function ValidacionFilterBar({
  view,
  q,
  servicio,
  tecnico,
  unidad,
  ticket,
  year,
  desde,
  hasta,
  pageSizeNum,
  hasFilters,
  tecnicos,
  years,
}: ValidacionFilterBarProps) {
  const base: BaseParams = { view, q, servicio, tecnico, unidad, ticket, year, desde, hasta, pageSizeNum };
  const clearHref = `/validacion?section=historial&view=${view}`;

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm space-y-3">
      {/* Servicio chips — solo en inventario */}
      {view === 'inventario' && (
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-gray-400 mr-1">Servicio:</span>
          {SERVICE_CHIPS.map((chip) => {
            const isActive = (chip.value ?? undefined) === servicio;
            return (
              <a
                key={chip.label}
                href={buildHref({ ...base, servicio: chip.value ?? undefined })}
                className={`px-3 py-1 rounded-full text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
                  isActive
                    ? 'bg-brand-primary text-white'
                    : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                }`}
              >
                {chip.label}
              </a>
            );
          })}
        </div>
      )}

      {/* Búsqueda + selects */}
      <form method="GET" action="/validacion" className="flex flex-wrap gap-2">
        <input type="hidden" name="section" value="historial" />
        <input type="hidden" name="view" value={view} />
        {servicio && view === 'inventario' && (
          <input type="hidden" name="servicio" value={servicio} />
        )}
        {pageSizeNum !== 20 && <input type="hidden" name="pageSize" value={pageSizeNum} />}

        <label htmlFor="val-q" className="sr-only">Búsqueda (técnico, ticket, OT)</label>
        <input
          id="val-q"
          type="text"
          name="q"
          defaultValue={q ?? ''}
          placeholder="Buscar técnico, ticket, OT..."
          className="h-9 rounded-lg border border-gray-200 px-3 text-xs text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary w-52"
        />

        <label htmlFor="val-unidad" className="sr-only">Unidad / placa</label>
        <input
          id="val-unidad"
          type="text"
          name="unidad"
          defaultValue={unidad ?? ''}
          placeholder="Unidad / placa"
          className="h-9 w-36 rounded-lg border border-gray-200 px-3 text-xs text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary"
        />

        {tecnicos.length > 0 && (
          <>
            <label htmlFor="val-tecnico" className="sr-only">Técnico</label>
            <select
              id="val-tecnico"
              name="tecnico"
              defaultValue={tecnico ?? ''}
              className="h-9 rounded-lg border border-gray-200 px-2 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-primary"
            >
              <option value="">Técnico</option>
              {tecnicos.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </>
        )}

        {years.length > 0 && (
          <>
            <label htmlFor="val-year" className="sr-only">Año</label>
            <select
              id="val-year"
              name="year"
              defaultValue={year ?? ''}
              className="h-9 rounded-lg border border-gray-200 px-2 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-primary"
            >
              <option value="">Año</option>
              {years.map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </>
        )}

        <label htmlFor="val-ticket" className="sr-only">Ticket</label>
        <input
          id="val-ticket"
          type="text"
          name="ticket"
          defaultValue={ticket ?? ''}
          placeholder="Ticket"
          className="h-9 w-32 rounded-lg border border-gray-200 px-3 text-xs text-gray-700 placeholder:text-gray-300 focus:outline-none focus:ring-1 focus:ring-brand-primary"
        />

        <div className="flex items-center gap-1.5">
          <label htmlFor="val-desde" className="text-xs font-medium text-gray-400">Del</label>
          <input
            id="val-desde"
            type="date"
            name="desde"
            defaultValue={desde ?? ''}
            className="h-9 w-34 rounded-lg border border-gray-200 px-2 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
          <label htmlFor="val-hasta" className="text-xs font-medium text-gray-400">al</label>
          <input
            id="val-hasta"
            type="date"
            name="hasta"
            defaultValue={hasta ?? ''}
            className="h-9 w-34 rounded-lg border border-gray-200 px-2 text-xs text-gray-700 focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
        </div>

        <button
          type="submit"
          className="h-9 rounded-lg bg-brand-primary px-4 text-xs text-white hover:bg-brand-secondary transition-colors"
        >
          Buscar
        </button>

        {hasFilters && (
          <a
            href={clearHref}
            className="h-9 flex items-center rounded-lg border border-gray-200 px-3 text-xs text-gray-500 hover:border-gray-300 hover:text-gray-700 transition-colors"
          >
            Limpiar
          </a>
        )}
      </form>

      {/* Active filter chips */}
      {hasFilters && (
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-gray-300 mr-0.5">Activos:</span>
          {q && (
            <ActiveChip
              label={`"${q.length > 22 ? q.slice(0, 22) + '…' : q}"`}
              href={buildHref({ ...base, q: undefined })}
            />
          )}
          {unidad && (
            <ActiveChip
              label={`Unidad: ${unidad}`}
              href={buildHref({ ...base, unidad: undefined })}
            />
          )}
          {servicio && view === 'inventario' && (
            <ActiveChip
              label={SERVICE_LABELS[servicio]}
              href={buildHref({ ...base, servicio: undefined })}
            />
          )}
          {tecnico && (
            <ActiveChip
              label={`Técnico: ${tecnico}`}
              href={buildHref({ ...base, tecnico: undefined })}
            />
          )}
          {ticket && (
            <ActiveChip
              label={`Ticket: ${ticket}`}
              href={buildHref({ ...base, ticket: undefined })}
            />
          )}
          {year && (
            <ActiveChip
              label={String(year)}
              href={buildHref({ ...base, year: undefined })}
            />
          )}
          {(desde || hasta) && (
            <ActiveChip
              label={
                desde && hasta
                  ? `${desde} – ${hasta}`
                  : desde
                  ? `Desde ${desde}`
                  : `Hasta ${hasta}`
              }
              href={buildHref({ ...base, desde: undefined, hasta: undefined })}
            />
          )}
        </div>
      )}

      {/* Page size */}
      <div className="flex items-center gap-2">
        <span className="text-xs text-gray-400">Por página:</span>
        {VALID_PAGE_SIZES.map((size) => (
          <a
            key={size}
            href={buildHref({ ...base, pageSizeNum: size })}
            className={`px-2 py-0.5 text-xs rounded transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary ${
              size === pageSizeNum
                ? 'bg-brand-primary text-white font-semibold'
                : 'text-gray-500 hover:text-brand-primary'
            }`}
          >
            {size}
          </a>
        ))}
      </div>
    </div>
  );
}
