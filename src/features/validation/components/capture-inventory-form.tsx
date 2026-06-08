'use client';

import { useState, useTransition } from 'react';
import { createValidationRecord } from '@/server/validation/actions';
import { CHECKLIST_INSTALACION, CHECKLIST_LABELS, SERVICE_LABELS } from '../types';
import { FormBanner } from '@/shared/components/form-banner';
import type { ValidationCaptureOptions } from '@/server/validation/options';
import type { ValidationService } from '../types';

interface Props {
  defaultDate: string;
  options: ValidationCaptureOptions;
}

const CHECKLIST = CHECKLIST_INSTALACION as readonly string[];
const SERVICES = Object.keys(SERVICE_LABELS) as ValidationService[];

function buildInitialItems(): Record<string, number> {
  return Object.fromEntries(CHECKLIST.map((c) => [c, 0]));
}

function QuantityItem({
  campo,
  value,
  onChange,
}: {
  campo: string;
  value: number;
  onChange: (campo: string, value: number) => void;
}) {
  return (
    <div className="flex items-center gap-2 py-0.5">
      <input
        type="number"
        min={0}
        step={1}
        value={value === 0 ? '' : value}
        placeholder="0"
        onChange={(e) => {
          const raw = Math.max(0, Math.floor(Number(e.target.value) || 0));
          onChange(campo, raw);
        }}
        className={`w-14 h-7 rounded border text-center text-xs tabular-nums focus:outline-none focus:ring-2 focus:ring-brand-primary transition-colors ${
          value > 0
            ? 'border-brand-primary bg-brand-primary/5 text-gray-800 font-semibold'
            : 'border-gray-200 bg-white text-gray-400'
        }`}
      />
      <span
        className={`text-xs leading-tight truncate ${
          value > 0 ? 'text-gray-800 font-medium' : 'text-gray-500'
        }`}
      >
        {CHECKLIST_LABELS[campo] ?? campo}
      </span>
    </div>
  );
}

const FIELD_CLS =
  'w-full h-9 rounded-lg border border-gray-200 px-3 text-sm text-gray-800 placeholder:text-gray-300 focus:outline-none focus:ring-2 focus:ring-brand-primary bg-white';

export function CaptureInventoryForm({ defaultDate, options }: Props) {
  const [items, setItems] = useState<Record<string, number>>(buildInitialItems);
  const [selectedService, setSelectedService] = useState<ValidationService | undefined>(undefined);
  const [result, setResult] = useState<{ success: boolean; error?: string } | null>(null);
  const [isPending, startTransition] = useTransition();

  const totalPiezas = Object.values(items).reduce((s, v) => s + v, 0);
  const tiposUsados = Object.values(items).filter((v) => v > 0).length;
  const hasAny = tiposUsados > 0;

  function setItemQty(campo: string, value: number) {
    setItems((prev) => ({ ...prev, [campo]: value }));
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setResult(null);

    if (!hasAny) {
      setResult({ success: false, error: 'Registra al menos una pieza de equipo con cantidad mayor a 0.' });
      return;
    }

    const data = new FormData(e.currentTarget);
    const form = e.currentTarget;

    startTransition(async () => {
      const res = await createValidationRecord({
        tipo: 'instalacion',
        unidad: (data.get('unidad') as string) ?? '',
        fecha: (data.get('fecha') as string) ?? '',
        servicio: (data.get('servicio') as string) || undefined,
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
        setSelectedService(undefined);
      }
      // No reset on error — preserve form data so user can correct without re-entering
    });
  }

  const half = Math.ceil(CHECKLIST.length / 2);
  const col1 = CHECKLIST.slice(0, half);
  const col2 = CHECKLIST.slice(half);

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
              list="inv-units-list"
              placeholder={options.units.length > 0 ? 'Buscar placa…' : 'Ej. ABC-1234'}
              className={FIELD_CLS}
              autoComplete="off"
            />
            {options.units.length > 0 ? (
              <>
                <datalist id="inv-units-list">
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

          {/* Servicio */}
          <fieldset>
            <legend className="block text-xs font-medium text-gray-700 mb-2">
              Servicio <span className="text-red-500">*</span>
            </legend>
            <div className="flex gap-2">
              {SERVICES.map((key) => (
                <label
                  key={key}
                  className={`relative flex-1 flex flex-col items-center justify-center gap-1 rounded-lg border px-2 py-2.5 cursor-pointer text-center transition-all focus-within:ring-2 focus-within:ring-brand-primary focus-within:ring-offset-1 ${
                    selectedService === key
                      ? 'border-brand-primary bg-brand-primary/5 text-brand-primary'
                      : 'border-gray-200 bg-white text-gray-600 hover:border-gray-300'
                  }`}
                >
                  <input
                    type="radio"
                    name="servicio"
                    value={key}
                    required
                    checked={selectedService === key}
                    onChange={() => setSelectedService(key)}
                    className="sr-only"
                  />
                  <span className={`text-[11px] font-semibold leading-tight ${selectedService === key ? 'text-brand-primary' : 'text-gray-700'}`}>
                    {SERVICE_LABELS[key]}
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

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
                <p className="mt-1 text-[10px] text-amber-600">Sin técnicos activos en catálogo.</p>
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
                  list="inv-ot-list"
                  placeholder="Buscar OT…"
                  className={FIELD_CLS}
                  autoComplete="off"
                />
                <datalist id="inv-ot-list">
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

        {/* Right: quantity inputs */}
        <div className="lg:col-span-3 rounded-xl border border-gray-200 bg-white p-5 shadow-sm flex flex-col">
          <div className="flex items-center justify-between mb-3">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400">
              Inventario de equipo
            </p>
            <div className="flex items-center gap-3 text-xs tabular-nums">
              <span className={tiposUsados > 0 ? 'text-brand-primary font-semibold' : 'text-gray-400'}>
                {tiposUsados} tipo{tiposUsados !== 1 ? 's' : ''}
              </span>
              <span className={totalPiezas > 0 ? 'text-gray-700 font-semibold' : 'text-gray-300'}>
                {totalPiezas} pieza{totalPiezas !== 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="flex gap-6 flex-1">
            <div className="flex-1 space-y-0.5">
              {col1.map((campo) => (
                <QuantityItem
                  key={campo}
                  campo={campo}
                  value={items[campo]}
                  onChange={setItemQty}
                />
              ))}
            </div>
            <div className="flex-1 space-y-0.5">
              {col2.map((campo) => (
                <QuantityItem
                  key={campo}
                  campo={campo}
                  value={items[campo]}
                  onChange={setItemQty}
                />
              ))}
            </div>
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
              disabled={isPending || !hasAny}
              className="w-full h-10 rounded-lg bg-brand-primary text-white text-sm font-medium hover:bg-brand-secondary transition-colors disabled:opacity-60 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
            >
              {isPending ? 'Guardando…' : 'Guardar Inventario Técnico'}
            </button>
          </div>
        </div>
      </div>
    </form>
  );
}
