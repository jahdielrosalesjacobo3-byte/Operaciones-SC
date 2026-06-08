import type { ValidationRow } from '../types';
import { EmptyState } from '@/shared/components/empty-state';

function EstatusBadge({ checked, total }: { checked: number; total: number }) {
  const isCompleto = total > 0 && checked === total;
  if (isCompleto) {
    return (
      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
        Completo
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-red-50 px-2 py-0.5 text-[11px] font-medium text-red-700 ring-1 ring-red-200">
      Incompleto
    </span>
  );
}

function ItemsBar({ ok, total }: { ok: number; total: number }) {
  const fallidos = total - ok;
  return (
    <div className="flex items-center gap-3 text-[11px] tabular-nums">
      <span className="flex items-center gap-1 text-emerald-700">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-emerald-500" />
        {ok} OK
      </span>
      <span className="flex items-center gap-1 text-red-600">
        <span className="inline-block h-1.5 w-1.5 rounded-full bg-red-400" />
        {fallidos} fallo
      </span>
    </div>
  );
}


interface OperationalStatusViewProps {
  rows: ValidationRow[];
  hasFilters: boolean;
}

export function OperationalStatusView({ rows, hasFilters }: OperationalStatusViewProps) {
  if (rows.length === 0) {
    return hasFilters ? (
      <EmptyState
        title="Sin resultados con los filtros aplicados."
        description="Modifica o limpia los filtros para ampliar la búsqueda."
        actionLabel="Limpiar filtros"
        actionHref="/validacion?section=historial&view=estado"
      />
    ) : (
      <EmptyState
        title="No hay registros de Estado Operativo aún."
        description="Ve a Captura para registrar el primero."
        actionLabel="Ir a Captura"
        actionHref="/validacion?section=captura&view=estado"
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50">
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Unidad</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Fecha</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">OT</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Técnico</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Ticket</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Componentes</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Estatus</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-3 font-mono font-bold text-[12px] text-gray-800 whitespace-nowrap">{row.unidad}</td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap tabular-nums">
                {row.fecha.toLocaleDateString('es-MX', {
                  day: '2-digit',
                  month: 'short',
                  year: 'numeric',
                })}
              </td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{row.ot ?? '—'}</td>
              <td className="px-4 py-3 text-gray-600 whitespace-nowrap">{row.tecnico ?? '—'}</td>
              <td className="px-4 py-3 text-gray-500 whitespace-nowrap">{row.ticket ?? '—'}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <ItemsBar ok={row.checkedItems} total={row.totalItems} />
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <EstatusBadge checked={row.checkedItems} total={row.totalItems} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
