import type { ValidationRow, ValidationEstatus, ValidationService } from '../types';
import { SERVICE_LABELS } from '../types';
import { EmptyState } from '@/shared/components/empty-state';

function AvanceBar({ checked, total }: { checked: number; total: number }) {
  const pct = total === 0 ? 0 : Math.round((checked / total) * 100);
  return (
    <div className="flex items-center gap-2 min-w-[90px]">
      <div className="flex-1 h-1.5 rounded-full bg-gray-100 overflow-hidden">
        <div
          className={`h-full rounded-full ${pct === 100 ? 'bg-emerald-500' : pct > 0 ? 'bg-amber-400' : 'bg-gray-200'}`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className="text-[11px] tabular-nums text-gray-500 w-10 shrink-0 text-right">
        {checked}/{total}
      </span>
    </div>
  );
}

function InventarySummary({ inventoryItems }: { inventoryItems: { equipo: string; cantidad: number }[] }) {
  const totalPiezas = inventoryItems.reduce((s, i) => s + i.cantidad, 0);
  const tiposUsados = inventoryItems.length;
  return (
    <div className="flex flex-col gap-0.5">
      <span className="text-[11px] tabular-nums font-semibold text-gray-700">
        {totalPiezas} pieza{totalPiezas !== 1 ? 's' : ''}
      </span>
      <span className="text-[10px] text-gray-400">
        {tiposUsados} tipo{tiposUsados !== 1 ? 's' : ''}
      </span>
    </div>
  );
}

function EstatusBadge({ estatus }: { estatus: ValidationEstatus }) {
  if (estatus === 'completo') {
    return (
      <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-emerald-700 ring-1 ring-emerald-200">
        Completo
      </span>
    );
  }
  return (
    <span className="inline-flex rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-amber-700 ring-1 ring-amber-200">
      Incompleto
    </span>
  );
}

function ServicioBadge({ servicio }: { servicio: string | null }) {
  if (!servicio) {
    return <span className="text-gray-400">—</span>;
  }
  const label = SERVICE_LABELS[servicio as ValidationService] ?? servicio;
  const colorMap: Record<string, string> = {
    instalacion: 'bg-blue-50 text-blue-700 ring-blue-200',
    correctivo: 'bg-red-50 text-red-700 ring-red-200',
    preventivo: 'bg-violet-50 text-violet-700 ring-violet-200',
  };
  const color = colorMap[servicio] ?? 'bg-gray-50 text-gray-600 ring-gray-200';
  return (
    <span className={`inline-flex rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${color}`}>
      {label}
    </span>
  );
}


interface InventoryViewProps {
  rows: ValidationRow[];
  hasFilters: boolean;
}

export function InventoryView({ rows, hasFilters }: InventoryViewProps) {
  if (rows.length === 0) {
    return hasFilters ? (
      <EmptyState
        title="Sin resultados con los filtros aplicados."
        description="Modifica o limpia los filtros para ampliar la búsqueda."
        actionLabel="Limpiar filtros"
        actionHref="/validacion?section=historial&view=inventario"
      />
    ) : (
      <EmptyState
        title="No hay registros de Inventario Técnico aún."
        description="Ve a Captura para registrar el primero."
        actionLabel="Ir a Captura"
        actionHref="/validacion?section=captura&view=inventario"
      />
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full text-xs">
        <thead>
          <tr className="border-b border-gray-100 bg-gray-50">
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Unidad</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Servicio</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Fecha</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">OT</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Técnico</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Ticket</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Inventario</th>
            <th className="px-4 py-3 text-left font-medium text-gray-500 whitespace-nowrap">Estatus</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-50">
          {rows.map((row) => (
            <tr key={row.id} className="hover:bg-gray-50/60 transition-colors">
              <td className="px-4 py-3 font-mono font-bold text-[12px] text-gray-800 whitespace-nowrap">{row.unidad}</td>
              <td className="px-4 py-3 whitespace-nowrap">
                <ServicioBadge servicio={row.servicio} />
              </td>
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
                {row.inventoryItems && row.inventoryItems.length > 0 ? (
                  <InventarySummary inventoryItems={row.inventoryItems} />
                ) : (
                  <AvanceBar checked={row.checkedItems} total={row.totalItems} />
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap">
                <EstatusBadge estatus={row.estatus} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
