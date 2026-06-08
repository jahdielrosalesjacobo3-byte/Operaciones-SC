'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DialogShell } from '@/features/concentrado/components/dialog-shell';
import { addEquipmentLine } from '@/server/concentrado/actions';
import type { EquipmentRate } from '@/features/concentrado/types';
import {
  formatConcentradoCurrency as fmt,
  inputClassName as inputCls,
  selectClassName as selectCls,
} from '@/features/concentrado/utils/format';

export function NewEquipmentDialog({
  lineId, placa, equipmentRates, onDone,
}: {
  lineId: number;
  placa: string | null;
  equipmentRates: EquipmentRate[];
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
    fd.set('lineId', String(lineId));
    startTransition(async () => {
      const res = await addEquipmentLine(fd);
      if (res.error) { setError(res.error); return; }
      router.refresh();
      close();
      onDone();
    });
  }

  return (
    <>
      <button type="button" onClick={open} className="inline-flex items-center gap-1 px-2 h-6 text-[10px] font-medium text-slate-600 border border-slate-200 hover:bg-slate-50 rounded transition-colors">
        + Equipo
      </button>
      <DialogShell dialogRef={dialogRef} title={`Agregar equipo${placa ? ` — ${placa}` : ''}`} onClose={close}>
        <form ref={formRef} onSubmit={handleSubmit} className="flex-1 min-h-0 flex flex-col overflow-hidden">
          <div className="flex-1 overflow-y-auto px-6 py-5 space-y-3">
            {error && <p className="text-xs text-red-600 bg-red-50 border border-red-200 rounded px-3 py-2">{error}</p>}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Equipo <span className="text-red-500">*</span></label>
              <select name="equipmentName" required className={selectCls}>
                <option value="">— Seleccionar —</option>
                {equipmentRates.map((e) => (
                  <option key={e.id} value={e.name}>{e.name} — {fmt(e.price)}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Cantidad <span className="text-red-500">*</span></label>
              <input name="quantity" type="number" min="1" step="1" defaultValue="1" required className={inputCls} />
            </div>
          </div>
          <div className="flex-shrink-0 flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <button type="button" onClick={close} className="px-4 py-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={pending} className="px-4 py-1.5 text-sm font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md disabled:opacity-50 transition-colors">
              {pending ? 'Guardando…' : 'Agregar'}
            </button>
          </div>
        </form>
      </DialogShell>
    </>
  );
}
