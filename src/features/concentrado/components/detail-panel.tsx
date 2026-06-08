'use client';

import { NewLineDialog } from '@/features/concentrado/components/new-line-dialog';
import { NewEquipmentDialog } from '@/features/concentrado/components/new-equipment-dialog';
import type { OdtRow, ServiceRate, EquipmentRate, CedisRate } from '@/features/concentrado/types';
import {
  formatConcentradoCurrency as fmt,
  formatConcentradoDate as fmtDate,
} from '@/features/concentrado/utils/format';

export function DetailPanel({
  row, serviceRates, equipmentRates, cedisRates,
}: {
  row: OdtRow;
  serviceRates: ServiceRate[];
  equipmentRates: EquipmentRate[];
  cedisRates: CedisRate[];
}) {
  return (
    <tr>
      <td colSpan={14} className="bg-slate-50 border-t border-slate-200 px-6 py-4">
        <div className="space-y-3">
          {row.lines.length === 0 && (
            <p className="text-xs text-slate-400 italic">Sin líneas. Agrega una línea para registrar placa y servicio.</p>
          )}
          {row.lines.map((line) => (
            <div key={line.id} className="bg-white rounded-lg border border-slate-200 p-3">
              <div className="flex items-center gap-4 flex-wrap mb-2">
                <span className="text-[12px] font-semibold text-slate-800">{line.placa ?? '— sin placa —'}</span>
                {line.servicioNombre && <span className="text-[11px] text-blue-700 bg-blue-50 px-2 py-0.5 rounded">{line.servicioNombre}</span>}
                {line.cedisNombre   && <span className="text-[11px] text-slate-500">{line.cedisNombre}</span>}
                {line.fecha         && <span className="text-[11px] text-slate-400">{fmtDate(line.fecha)}</span>}
                {line.estatus       && (
                  <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${line.estatus === 'Cobro' ? 'bg-green-100 text-green-700' : 'bg-yellow-100 text-yellow-700'}`}>
                    {line.estatus}
                  </span>
                )}
                <div className="ml-auto flex items-center gap-2 text-[12px] text-slate-500">
                  <span>Viáticos: <strong>{fmt(line.viaticos)}</strong></span>
                  <span>Servicio: <strong>{fmt(line.servicioTotal)}</strong></span>
                  <span>Equipo: <strong>{fmt(line.equipoTotal)}</strong></span>
                  <span>Total: <strong className="text-slate-800">{fmt(line.subtotal)}</strong></span>
                  <NewEquipmentDialog lineId={line.id} placa={line.placa} equipmentRates={equipmentRates} onDone={() => {}} />
                </div>
              </div>
              {line.equipmentLines.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic mt-1">Sin equipos</p>
              ) : (
                <table className="w-full text-[11px] border-collapse mt-1">
                  <thead>
                    <tr className="bg-slate-50">
                      <th className="text-left py-1 px-2 text-slate-500 font-semibold">Equipo</th>
                      <th className="text-right py-1 px-2 text-slate-500 font-semibold">Cant.</th>
                      <th className="text-right py-1 px-2 text-slate-500 font-semibold">P. Unit.</th>
                      <th className="text-right py-1 px-2 text-slate-500 font-semibold">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {line.equipmentLines.map((eq) => (
                      <tr key={eq.id}>
                        <td className="py-1 px-2 text-slate-700">{eq.equipmentName}</td>
                        <td className="py-1 px-2 text-right text-slate-600">{eq.quantity}</td>
                        <td className="py-1 px-2 text-right text-slate-500">{fmt(eq.unitPrice)}</td>
                        <td className="py-1 px-2 text-right font-semibold text-slate-800">{fmt(eq.total)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
              {line.observaciones && <p className="text-[11px] text-slate-400 mt-1 italic">{line.observaciones}</p>}
            </div>
          ))}
          <div className="mt-1">
            <NewLineDialog
              odtId={row.id}
              odtNum={row.numOds}
              serviceRates={serviceRates}
              cedisRates={cedisRates}
              onDone={() => {}}
            />
          </div>
        </div>
      </td>
    </tr>
  );
}
