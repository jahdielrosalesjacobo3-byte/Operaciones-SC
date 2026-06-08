'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DialogShell } from '@/features/concentrado/components/dialog-shell';
import { createOdtConcentrateFull } from '@/server/concentrado/actions';
import type { CedisRate, ServiceRate, EquipmentRate } from '@/features/concentrado/types';
import {
  formatConcentradoCurrency as fmt,
  inputClassName as inputCls,
  selectClassName as selectCls,
} from '@/features/concentrado/utils/format';

interface EquipRow { equipmentName: string; quantity: number }

export function NewOdsDialog({
  cedisRates, serviceRates, equipmentRates, onDone,
}: {
  cedisRates: CedisRate[];
  serviceRates: ServiceRate[];
  equipmentRates: EquipmentRate[];
  onDone: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef   = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError]           = useState<string | null>(null);
  const [selCedis, setSelCedis]     = useState('');
  const [selServicio, setSelServicio] = useState('');
  const [equipRows, setEquipRows]   = useState<EquipRow[]>([]);
  const router = useRouter();

  const rateMap = new Map(equipmentRates.map((r) => [r.name, r.price]));

  const previewViaticos     = cedisRates.find((c) => c.cedisName === selCedis)?.viaticos ?? 0;
  const previewServicio     = serviceRates.find((s) => s.name === selServicio)?.price ?? 0;
  const previewEquipo       = equipRows.reduce((s, r) => s + r.quantity * (rateMap.get(r.equipmentName) ?? 0), 0);
  const previewSubtotal     = previewViaticos + previewServicio + previewEquipo;

  function addEquipRow() {
    setEquipRows((prev) => [...prev, { equipmentName: '', quantity: 1 }]);
  }

  function removeEquipRow(idx: number) {
    setEquipRows((prev) => prev.filter((_, i) => i !== idx));
  }

  function updateEquipRow(idx: number, patch: Partial<EquipRow>) {
    setEquipRows((prev) => prev.map((r, i) => (i === idx ? { ...r, ...patch } : r)));
  }

  function open() {
    setError(null);
    setSelCedis('');
    setSelServicio('');
    setEquipRows([]);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
    formRef.current?.reset();
    setError(null);
    setSelCedis('');
    setSelServicio('');
    setEquipRows([]);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    const validEquip = equipRows.filter((r) => r.equipmentName && r.quantity > 0);
    fd.set('equipmentItems', JSON.stringify(validEquip));
    startTransition(async () => {
      const res = await createOdtConcentrateFull(fd);
      if (res.error) { setError(res.error); return; }
      router.refresh();
      close();
      onDone();
    });
  }

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-1 px-4 h-8 text-xs font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md transition-colors">
        + Nueva ODS
      </button>

      <DialogShell dialogRef={dialogRef} title="Nueva ODS" onClose={close}>
        <form ref={formRef} onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-5">
            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}

            {/* 1. Datos generales */}
            <section>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Datos generales</p>
              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Num ODS <span className="text-red-500">*</span></label>
                  <input name="numOds" type="text" required className={inputCls} placeholder="Ej. ODS-001" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Ticket</label>
                    <input name="ticket" type="text" className={inputCls} placeholder="Opcional" />
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Fecha</label>
                    <input name="fecha" type="date" className={inputCls} />
                  </div>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">CEDIS</label>
                    <select name="cedisNombre" value={selCedis} onChange={(e) => setSelCedis(e.target.value)} className={selectCls}>
                      <option value="">— Seleccionar —</option>
                      {cedisRates.map((c) => (
                        <option key={c.id} value={c.cedisName}>{c.cedisName}</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-medium text-slate-600 mb-1">Estatus</label>
                    <select name="estatus" className={selectCls}>
                      <option value="">— Seleccionar —</option>
                      <option value="Cobro">Cobro</option>
                      <option value="Garantia">Garantia</option>
                    </select>
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Observaciones</label>
                  <input name="observaciones" type="text" className={inputCls} placeholder="Opcional" />
                </div>
              </div>
            </section>

            {/* 2. Servicio / Placa */}
            <section>
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Servicio / Placa</p>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Servicio</label>
                  <select name="servicioNombre" value={selServicio} onChange={(e) => setSelServicio(e.target.value)} className={selectCls}>
                    <option value="">— Seleccionar —</option>
                    {serviceRates.map((s) => (
                      <option key={s.id} value={s.name}>{s.name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-600 mb-1">Placa</label>
                  <input name="placa" type="text" className={inputCls} placeholder="Ej. ABC-123" />
                </div>
              </div>
            </section>

            {/* 3. Equipos */}
            <section>
              <div className="flex items-center justify-between mb-2">
                <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide">Equipos</p>
                <button type="button" onClick={addEquipRow} className="inline-flex items-center gap-1 px-2.5 h-6 text-[11px] font-medium text-blue-700 border border-blue-200 hover:bg-blue-50 rounded transition-colors">
                  + Equipo
                </button>
              </div>
              {equipRows.length === 0 ? (
                <p className="text-[11px] text-slate-400 italic">Sin equipos — opcional</p>
              ) : (
                <div className="space-y-2">
                  {/* header row */}
                  <div className="grid grid-cols-[1fr_60px_80px_80px_28px] gap-2 text-[10px] font-semibold text-slate-400 uppercase px-1">
                    <span>Equipo</span><span className="text-center">Cant.</span><span className="text-right">P. Unit.</span><span className="text-right">Total</span><span />
                  </div>
                  {equipRows.map((row, idx) => {
                    const unitPrice = rateMap.get(row.equipmentName) ?? 0;
                    const total = row.quantity * unitPrice;
                    return (
                      <div key={idx} className="grid grid-cols-[1fr_60px_80px_80px_28px] gap-2 items-center">
                        <select
                          value={row.equipmentName}
                          onChange={(e) => updateEquipRow(idx, { equipmentName: e.target.value })}
                          className="px-2 py-1 text-xs border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
                          required
                        >
                          <option value="">— Equipo —</option>
                          {equipmentRates.map((e) => (
                            <option key={e.id} value={e.name}>{e.name}</option>
                          ))}
                        </select>
                        <input
                          type="number" min="1" step="1"
                          value={row.quantity}
                          onChange={(e) => updateEquipRow(idx, { quantity: Math.max(1, parseInt(e.target.value) || 1) })}
                          className="px-2 py-1 text-xs text-center border border-slate-300 rounded-md bg-white focus:outline-none focus:border-blue-500"
                        />
                        <span className="text-right text-[11px] text-slate-500">{unitPrice > 0 ? fmt(unitPrice) : '—'}</span>
                        <span className="text-right text-[11px] font-semibold text-slate-700">{total > 0 ? fmt(total) : '—'}</span>
                        <button type="button" onClick={() => removeEquipRow(idx)} className="flex items-center justify-center w-6 h-6 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded transition-colors text-xs">✕</button>
                      </div>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 4. Resumen */}
            <section className="bg-slate-50 rounded-lg border border-slate-200 px-4 py-3">
              <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide mb-2">Resumen estimado</p>
              <div className="grid grid-cols-2 gap-x-4 gap-y-1 text-[12px]">
                <span className="text-slate-500">Servicio</span>
                <span className="text-right font-medium text-slate-700">{fmt(previewServicio)}</span>
                <span className="text-slate-500">Viáticos</span>
                <span className="text-right font-medium text-slate-700">{fmt(previewViaticos)}</span>
                <span className="text-slate-500">Equipos</span>
                <span className="text-right font-medium text-slate-700">{fmt(previewEquipo)}</span>
                <span className="text-slate-800 font-semibold border-t border-slate-200 pt-1 mt-0.5">Subtotal</span>
                <span className="text-right font-bold text-slate-900 border-t border-slate-200 pt-1 mt-0.5">{fmt(previewSubtotal)}</span>
              </div>
            </section>
          </div>

          <div className="flex-shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <button type="button" onClick={close} className="px-4 py-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={pending} className="px-4 py-1.5 text-sm font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md disabled:opacity-50 transition-colors">
              {pending ? 'Guardando…' : 'Crear ODS'}
            </button>
          </div>
        </form>
      </DialogShell>
    </>
  );
}
