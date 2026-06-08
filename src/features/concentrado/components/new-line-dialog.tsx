'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DialogShell } from '@/features/concentrado/components/dialog-shell';
import { createOdtConcentrateLine } from '@/server/concentrado/actions';
import type { ServiceRate, CedisRate } from '@/features/concentrado/types';
import {
  inputClassName as inputCls,
  selectClassName as selectCls,
} from '@/features/concentrado/utils/format';

export function NewLineDialog({
  odtId, odtNum, serviceRates, cedisRates, onDone,
}: {
  odtId: number;
  odtNum: string;
  serviceRates: ServiceRate[];
  cedisRates: CedisRate[];
  onDone: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef   = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const router = useRouter();

  function open()  { setError(null); dialogRef.current?.showModal(); }
  function close() { dialogRef.current?.close(); formRef.current?.reset(); setError(null); }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set('odtId', String(odtId));
    startTransition(async () => {
      const res = await createOdtConcentrateLine(fd);
      if (res.error) { setError(res.error); return; }
      router.refresh();
      close();
      onDone();
    });
  }

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-1 px-3 h-7 text-[11px] font-semibold text-blue-700 border border-blue-200 hover:bg-blue-50 rounded transition-colors">
        + Línea
      </button>
      <DialogShell dialogRef={dialogRef} title={`Nueva línea — ${odtNum}`} onClose={close}>
        <form ref={formRef} onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Servicio</label>
                <select name="servicioNombre" className={selectCls}>
                  <option value="">— Seleccionar —</option>
                  {serviceRates.map((s) => (
                    <option key={s.id} value={s.name}>{s.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">CEDIS</label>
                <select name="cedisNombre" className={selectCls}>
                  <option value="">— Seleccionar —</option>
                  {cedisRates.map((c) => (
                    <option key={c.id} value={c.cedisName}>{c.cedisName}</option>
                  ))}
                </select>
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Placa</label>
                <input name="placa" type="text" className={inputCls} placeholder="Ej. ABC-123" />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Fecha</label>
                <input name="fecha" type="date" className={inputCls} />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Ticket</label>
                <input name="ticket" type="text" className={inputCls} placeholder="Opcional" />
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
          <div className="flex-shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <button type="button" onClick={close} className="px-4 py-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={pending} className="px-4 py-1.5 text-sm font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md disabled:opacity-50 transition-colors">
              {pending ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </DialogShell>
    </>
  );
}
