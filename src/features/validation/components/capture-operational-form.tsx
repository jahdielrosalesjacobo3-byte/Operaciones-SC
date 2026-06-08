'use client';

import { useState, useTransition } from 'react';
import { createValidationRecord } from '@/server/validation/actions';
import { CHECKLIST_MONITOREO, CHECKLIST_LABELS, MONITOREO_GROUPS } from '../types';
import { FormBanner } from '@/shared/components/form-banner';
import type { ValidationCaptureOptions } from '@/server/validation/options';

interface Props {
  defaultDate: string;
  options: ValidationCaptureOptions;
}

const CHECKLIST = CHECKLIST_MONITOREO as readonly string[];

function buildInitialItems(): Record<string, boolean> {
  return Object.fromEntries(CHECKLIST.map((c) => [c, false]));
}

function CheckItem({
  campo,
  checked,
  onToggle,
}: {
  campo: string;
  checked: boolean;
  onToggle: (campo: string) => void;
}) {
  return (
    <label className="flex items-center gap-2 cursor-pointer group py-0.5">
      <input
        type="checkbox"
        checked={checked}
        onChange={() => onToggle(campo)}
        className="h-4 w-4 rounded border-gray-300 accent-brand-primary cursor-pointer flex-shrink-0"
      />
      <span
        className={`text-xs transition-colors leading-tight ${
          checked ? 'text-gray-800 font-medium' : 'text-gray-500 group-hover:text-gray-700'
        }`}
      >
        {CHECKLIST_LABELS[campo] ?? campo}
      </span>
    </label>
  );
}

const FIELD_CLS =
  'w-full h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-800 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-primary bg-white';

export function CaptureOperationalForm({ defaultDate, options }: Props) {
  const [items, setItems] = useState<Record<string, boolean>>(buildInitialItems);
  const [result, setResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const checkedCount = Object.values(items).filter(Boolean).length;
  const total = CHECKLIST.length;
  const pct = Math.round((checkedCount / total) * 100);
  const isCompleto = checkedCount === total && total > 0;

  function toggleItem(campo: string) {
    setItems((prev) => ({ ...prev, [campo]: !prev[campo] }));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(null);
    const data = new FormData(e.currentTarget);
    const form = e.currentTarget;

    startTransition(async () => {
      const res = await createValidationRecord({
        tipo: 'monitoreo',
        unidad: (data.get('unidad') as string) ?? '',
        fecha: (data.get('fecha') as string) ?? '',
        tecnico: (data.get('tecnico') as string) || undefined,
        ticket: (data.get('ticket') as string) || undefined,
        ot: (data.get('ot') as string) || undefined,
        region: (data.get('region') as string) || undefined,
        items,
      });
      setResult(res);
      if (res.success) {
        form.reset();
        setItems(buildInitialItems());
      }
      // No reset on error — preserve form data so user can correct
    });
  }

  return (
    <form onSubmit={handleSubmit}>
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-5">
        {/* Left: campos */}
        <div className="lg:col-span-2 rounded-xl border border-gray-200 bg-white p-5 shadow-sm space-y-4">
          <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
            Información del registro
          </p>

          {/* Unidad / Placa */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Unidad / Placa <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              name="unidad"
              required
              list="ops-units-list"
              placeholder={options.units.length > 0 ? 'Buscar placa…' : 'Ej. ABC-1234'}
              className={FIELD_CLS}
              autoComplete="off"
            />
            {options.units.length > 0 ? (
              <>
                <datalist id="ops-units-list">
                  {options.units.map((plate) => (
                    <option key={plate} value={plate} />
                  ))}
                </datalist>
                <p className="mt-1 text-[10px] text-gray-400">
                  {options.units.length} unidades en catálogo · si no aparece, se guarda como nueva
                </p>
              </>
            ) : (
              <p className="mt-1 text-[10px] text-amber-600">
                Sin unidades en catálogo. Captura la placa manualmente.
              </p>
            )}
          </div>

          {/* Técnico */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">Técnico</label>
            {options.technicians.length > 0 ? (
              <select name="tecnico" defaultValue="" className={FIELD_CLS}>
                <option value="">— Seleccionar técnico —</option>
                {options.technicians.map((name) => (
                  <option key={name} value={name}>
                    {name}
                  </option>
                ))}
              </select>
            ) : (
              <>
                <input
                  type="text"
                  name="tecnico"
                  placeholder="Nombre del técnico"
                  className={FIELD_CLS}
                />
                <p className="mt-1 text-[10px] text-amber-600">
                  Sin técnicos activos en catálogo.
                </p>
              </>
            )}
          </div>

          {/* OT */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">OT</label>
            {options.ots.length > 0 ? (
              <>
                <input
                  type="text"
                  name="ot"
                  list="ops-ot-list"
                  placeholder="Buscar OT…"
                  className={FIELD_CLS}
                  autoComplete="off"
                />
                <datalist id="ops-ot-list">
                  {options.ots.map((o) => (
                    <option
                      key={o.ot}
                      value={o.ot}
                      label={
                        o.cliente
                          ? `${o.ot} — ${o.proyecto} (${o.cliente})`
                          : `${o.ot} — ${o.proyecto}`
                      }
                    />
                  ))}
                </datalist>
              </>
            ) : (
              <>
                <input
                  type="text"
                  name="ot"
                  placeholder="Orden de trabajo"
                  className={FIELD_CLS}
                />
                <p className="mt-1 text-[10px] text-amber-600">Sin OTs activas en catálogo.</p>
              </>
            )}
          </div>

          <div className="grid grid-cols-2 gap-3">
            {/* Región */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Región</label>
              {options.regions.length > 0 ? (
                <select name="region" defaultValue="" className={FIELD_CLS}>
                  <option value="">— Región —</option>
                  {options.regions.map((r) => (
                    <option key={r} value={r}>
                      {r}
                    </option>
                  ))}
                </select>
              ) : (
                <>
                  <input
                    type="text"
                    name="region"
                    placeholder="Región"
                    className={FIELD_CLS}
                  />
                  <p className="mt-1 text-[10px] text-amber-600">Sin regiones en catálogo.</p>
                </>
              )}
            </div>

            {/* Ticket */}
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">Ticket</label>
              <input type="text" name="ticket" placeholder="Número" className={FIELD_CLS} />
            </div>
          </div>

          {/* Fecha */}
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Fecha <span className="text-red-500">*</span>
            </label>
            <input
              type="date"
              name="fecha"
              required
              defaultValue={defaultDate}
              suppressHydrationWarning
              className={FIELD_CLS}
            />
          </div>
        </div>

        {/* Right: checklist */}
        <div className="lg:col-span-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-2">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Componentes de monitoreo
            </p>
            <span
              className={`inline-flex items-center gap-1.5 text-xs font-semibold tabular-nums ${
                isCompleto ? 'text-emerald-600' : 'text-gray-500'
              }`}
            >
              {checkedCount}/{total}
              {isCompleto && (
                <span className="inline-flex rounded-full bg-emerald-100 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                  Completo
                </span>
              )}
            </span>
          </div>

          <div className="mb-4 h-1.5 rounded-full bg-gray-100 overflow-hidden">
            <div
              className={`h-full rounded-full transition-all duration-200 ${
                isCompleto ? 'bg-emerald-500' : pct > 0 ? 'bg-brand-primary' : 'bg-gray-200'
              }`}
              style={{ width: `${pct}%` }}
            />
          </div>

          <div className="grid grid-cols-2 gap-x-5 gap-y-4 flex-1">
            {MONITOREO_GROUPS.map((group) => {
              const groupChecked = group.items.filter((c) => items[c]).length;
              const groupTotal = group.items.length;
              const groupCompleto = groupChecked === groupTotal;
              return (
                <fieldset key={group.id} className="min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <legend className="text-[10px] font-semibold uppercase tracking-wide text-gray-400">
                      {group.label}
                    </legend>
                    <span
                      className={`text-[10px] font-semibold tabular-nums ${
                        groupCompleto ? 'text-emerald-600' : 'text-gray-400'
                      }`}
                    >
                      {groupChecked}/{groupTotal}
                    </span>
                  </div>
                  <div className="space-y-0.5">
                    {group.items.map((campo) => (
                      <CheckItem
                        key={campo}
                        campo={campo}
                        checked={items[campo]}
                        onToggle={toggleItem}
                      />
                    ))}
                  </div>
                </fieldset>
              );
            })}
          </div>

          <div className="mt-5 space-y-3">
            {result && (
              <FormBanner type={result.success ? 'success' : 'error'}>
                {result.success
                  ? 'Registro guardado correctamente.'
                  : (result.error ?? 'Error al guardar.')}
              </FormBanner>
            )}
            <button
              type="submit"
              disabled={isPending}
              className="w-full h-10 rounded-lg bg-brand-primary text-white text-sm font-medium hover:bg-brand-secondary transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              {isPending ? 'Guardando…' : 'Guardar Estado Operativo'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
