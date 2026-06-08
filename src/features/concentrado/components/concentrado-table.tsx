'use client';

import { DetailPanel } from '@/features/concentrado/components/detail-panel';
import { DeleteBtn } from '@/features/concentrado/components/delete-btn';
import { FacturaDialog } from '@/features/concentrado/components/factura-dialog';
import type { OdtRow, ServiceRate, EquipmentRate, CedisRate } from '@/features/concentrado/types';
import {
  formatConcentradoCurrency as fmt,
  formatConcentradoDate as fmtDate,
  tableHeadClassName as thCls,
  tableCellClassName as tdCls,
  tableMutedCellClassName as tdMuted,
} from '@/features/concentrado/utils/format';

export function ConcentradoTable({
  rows,
  totalRows,
  expandedId,
  toggleExpand,
  serviceRates,
  equipmentRates,
  cedisRates,
}: {
  rows: OdtRow[];
  totalRows: number;
  expandedId: number | null;
  toggleExpand: (id: number) => void;
  serviceRates: ServiceRate[];
  equipmentRates: EquipmentRate[];
  cedisRates: CedisRate[];
}) {
  return (
    <div className="flex-1 overflow-auto min-h-0 px-6 py-4">
      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        {rows.length === 0 ? (
          <div className="py-16 text-center text-sm text-slate-400">
            {totalRows === 0 ? 'Sin ODS. Crea la primera con "+ Nueva ODS".' : 'Sin resultados para los filtros aplicados.'}
          </div>
        ) : (
          <table className="w-full border-collapse text-[13px]">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200">
                <th className="py-2.5 px-3 w-8"></th>
                <th className={thCls}>Fecha</th>
                <th className={thCls}>Ticket</th>
                <th className={thCls}>Num ODS</th>
                <th className={thCls}>CEDIS</th>
                <th className={thCls}>Estatus</th>
                <th className={thCls}>Placas</th>
                <th className={`${thCls} text-right`}>Viáticos</th>
                <th className={`${thCls} text-right`}>Servicio $</th>
                <th className={`${thCls} text-right`}>Equipo $</th>
                <th className={`${thCls} text-right`}>Subtotal</th>
                <th className={thCls}>Factura</th>
                <th className={thCls}>Facturado</th>
                <th className="py-2.5 px-3 w-28"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => {
                const placas = Array.from(new Set(row.lines.map((l) => l.placa).filter(Boolean))).join(', ');
                const isOpen = expandedId === row.id;
                return [
                  <tr
                    key={row.id}
                    className={`hover:bg-slate-50 transition-colors cursor-pointer ${isOpen ? 'bg-blue-50' : ''}`}
                    onClick={() => toggleExpand(row.id)}
                  >
                    <td className="py-2.5 px-3 text-center text-slate-400 text-xs">{isOpen ? '▼' : '▶'}</td>
                    <td className={tdMuted}>{fmtDate(row.fecha)}</td>
                    <td className={tdMuted}>{row.ticket ?? '—'}</td>
                    <td className={`${tdCls} font-semibold`}>{row.numOds}</td>
                    <td className={tdMuted}>{row.cedisNombre ?? '—'}</td>
                    <td className={tdCls}>
                      {row.estatus ? (
                        <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${row.estatus === 'Cobro' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                          {row.estatus}
                        </span>
                      ) : '—'}
                    </td>
                    <td className={tdMuted} style={{ maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis' }}>
                      {placas || '—'}
                    </td>
                    <td className={`${tdCls} text-right`}>{fmt(row.viaticos)}</td>
                    <td className={`${tdCls} text-right`}>{fmt(row.servicioTotal)}</td>
                    <td className={`${tdCls} text-right`}>{fmt(row.equipoTotal)}</td>
                    <td className={`${tdCls} text-right font-semibold`}>{fmt(row.subtotal)}</td>
                    <td className={tdMuted}>{row.factura ?? '—'}</td>
                    <td className={tdCls}>
                      <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${row.facturado ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
                        {row.facturado ? 'Sí' : 'No'}
                      </span>
                    </td>
                    <td className="py-2.5 px-3" onClick={(e) => e.stopPropagation()}>
                      <div className="flex items-center gap-1.5 justify-end">
                        <FacturaDialog row={row} onDone={() => {}} />
                        <DeleteBtn id={row.id} />
                      </div>
                    </td>
                  </tr>,
                  isOpen && (
                    <DetailPanel
                      key={`detail-${row.id}`}
                      row={row}
                      serviceRates={serviceRates}
                      equipmentRates={equipmentRates}
                      cedisRates={cedisRates}
                    />
                  ),
                ];
              })}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
