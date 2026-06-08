'use client';

import { useRef, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DialogShell } from '@/features/concentrado/components/dialog-shell';
import { updateConcentradoFactura } from '@/server/concentrado/actions';
import type { OdtRow } from '@/features/concentrado/types';
import {
  inputClassName as inputCls,
  selectClassName as selectCls,
} from '@/features/concentrado/utils/format';

export function FacturaDialog({
  row, onDone,
}: {
  row: OdtRow;
  onDone: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef   = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function open()  { dialogRef.current?.showModal(); }
  function close() { dialogRef.current?.close(); }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    fd.set('id', String(row.id));
    startTransition(async () => {
      await updateConcentradoFactura(fd);
      router.refresh();
      close();
      onDone();
    });
  }

  const defaultFecha = row.fechaFactura ? new Date(row.fechaFactura).toISOString().slice(0, 10) : '';

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-1 px-2.5 h-6 text-[11px] font-medium text-amber-700 border border-amber-200 hover:bg-amber-50 rounded transition-colors">
        Factura
      </button>
      <DialogShell dialogRef={dialogRef} title={`Factura — ${row.numOds}`} onClose={close}>
        <form ref={formRef} onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Número de factura</label>
              <input name="factura" type="text" defaultValue={row.factura ?? ''} className={inputCls} placeholder="Ej. F-2026-001" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Facturado</label>
                <select name="facturado" defaultValue={row.facturado ? 'true' : 'false'} className={selectCls}>
                  <option value="false">No</option>
                  <option value="true">Sí</option>
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Fecha de factura</label>
                <input name="fechaFactura" type="date" defaultValue={defaultFecha} className={inputCls} />
              </div>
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
