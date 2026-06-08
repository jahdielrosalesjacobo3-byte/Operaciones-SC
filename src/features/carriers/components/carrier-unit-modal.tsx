'use client';

import { useRef, useState, useTransition } from 'react';
import { saveCarrierUnitAction } from '@/server/carriers/actions';
import {
  parseCredentialMode,
  serializeCredentialValue,
  type CredentialMode,
} from '../utils/credential-form';

const PROVIDERS = ['altan', 'globalstar', 'multicarrier', 'orion'] as const;
type Provider = (typeof PROVIDERS)[number];

const PROVIDER_INFO: Record<Provider, { label: string; helper: string }> = {
  altan: { label: 'ALTAN', helper: 'MSISDN' },
  globalstar: { label: 'GLOBALSTAR', helper: 'ESN' },
  multicarrier: { label: 'MULTICARRIER', helper: 'ID' },
  orion: { label: 'ORION', helper: 'ICCID' },
};

const T3B_REQUIRED: readonly string[] = ['altan', 'globalstar'];
const T3B_OPTIONAL_GROUP: readonly string[] = ['orion', 'multicarrier'];

export interface CarrierUnitData {
  id: number;
  idUnidad: string;
  cliente: string | null;
  region: string | null;
  ot: string | null;
  placa: string | null;
  cedisName: string | null;
  credentials: { provider: string; identifierValue: string | null }[];
}

export interface CarrierModalOptions {
  clientes?: string[];
  regions?: string[];
  ots?: string[];
  cedisNames?: string[];
}

interface CarrierUnitModalProps {
  trigger?: React.ReactNode;
  triggerLabel?: string;
  triggerClassName?: string;
  triggerAriaLabel?: string;
  initialData?: CarrierUnitData;
  prefill?: { ot?: string; cliente?: string; idUnidad?: string; cedisName?: string };
  options?: CarrierModalOptions;
}

const inputCls =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition-colors focus:border-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70';

const reqInputCls =
  'w-full rounded-md border border-brand-primary/50 bg-brand-primary/5 px-3 py-1.5 text-sm transition-colors focus:border-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70';

const selectCls =
  'w-full cursor-pointer rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition-colors focus:border-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/70';

const readonlyCls =
  'w-full cursor-default select-none rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500';

export function CarrierUnitModal({
  trigger,
  triggerLabel,
  triggerClassName,
  triggerAriaLabel,
  initialData,
  prefill,
  options,
}: CarrierUnitModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [modalKey, setModalKey] = useState(0);

  const isEdit = !!initialData;

  // isT3B: true if the only available client is T3B, or if the current/prefill value says T3B
  const singleClientIsT3B =
    options?.clientes?.length === 1 &&
    options.clientes[0].toUpperCase().includes('T3B');
  const isT3B =
    singleClientIsT3B ||
    (initialData?.cliente ?? prefill?.cliente ?? '').toUpperCase().includes('T3B');

  const credMap: Record<string, string> = {};
  if (initialData) {
    for (const c of initialData.credentials) {
      credMap[c.provider] = c.identifierValue ?? '';
    }
  }

  function open() {
    setModalKey((k) => k + 1);
    setError(null);
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
    formRef.current?.reset();
    setError(null);
  }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    const formData = new FormData(e.currentTarget);
    startTransition(async () => {
      const result = await saveCarrierUnitAction(formData);
      if (result.ok) {
        close();
      } else {
        setError(result.error);
      }
    });
  }

  const defaultTriggerCls =
    triggerClassName ??
    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-md bg-brand-primary px-3 text-xs font-semibold text-white transition-colors hover:bg-brand-secondary';

  // Derived option states
  const hasClientes = (options?.clientes?.length ?? 0) > 0;
  const singleCliente = hasClientes && options!.clientes!.length === 1;
  const hasRegions = (options?.regions?.length ?? 0) > 0;
  const hasOts = (options?.ots?.length ?? 0) > 0;
  const hasCedis = (options?.cedisNames?.length ?? 0) > 0;

  return (
    <>
      {trigger ? (
        <button
          type="button"
          onClick={open}
          aria-label={triggerAriaLabel}
          className="cursor-pointer appearance-none border-0 bg-transparent p-0"
        >
          {trigger}
        </button>
      ) : (
        <button type="button" onClick={open} className={defaultTriggerCls}>
          {triggerLabel ?? (isEdit ? 'Editar' : '+ Nueva unidad')}
        </button>
      )}

      <dialog
        ref={dialogRef}
        className="w-[600px] max-w-[95vw] rounded-xl border border-slate-200 bg-white p-0 shadow-2xl backdrop:bg-black/40"
        onClick={(e) => {
          if (e.target === e.currentTarget) close();
        }}
      >
        <form ref={formRef} onSubmit={handleSubmit}>
          {isEdit && <input type="hidden" name="_id" value={initialData.id} />}

          {/* Header */}
          <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                {isEdit ? `Editar unidad · ${initialData.idUnidad}` : 'Nueva unidad carrier'}
              </h2>
              {isT3B && (
                <p className="mt-0.5 text-[11px] font-medium text-blue-600">
                  Cliente T3B — requiere: Altan + Globalstar + Orion o Multicarrier
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={close}
              aria-label="Cerrar"
              className="flex h-7 w-7 cursor-pointer items-center justify-center rounded text-lg leading-none text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>

          {/* Body */}
          <div className="grid max-h-[60vh] grid-cols-2 gap-x-4 gap-y-3 overflow-y-auto px-6 py-5">
            <Field label="ID Unidad *">
              <input
                name="idUnidad"
                type="text"
                required
                defaultValue={initialData?.idUnidad ?? prefill?.idUnidad ?? ''}
                placeholder="Ej. UNIT-0042"
                className={inputCls}
              />
            </Field>

            {/* Cliente — readonly si solo existe T3B, select si hay varios, input si no hay lista */}
            <Field label="Cliente">
              {singleCliente ? (
                <>
                  <input
                    name="cliente"
                    type="text"
                    readOnly
                    aria-readonly="true"
                    defaultValue={options!.clientes![0]}
                    className={readonlyCls}
                  />
                </>
              ) : hasClientes ? (
                <select
                  name="cliente"
                  defaultValue={initialData?.cliente ?? prefill?.cliente ?? ''}
                  className={selectCls}
                >
                  <option value="">Seleccionar cliente</option>
                  {options!.clientes!.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <input
                  name="cliente"
                  type="text"
                  defaultValue={initialData?.cliente ?? prefill?.cliente ?? ''}
                  placeholder="Ej. T3B"
                  className={inputCls}
                />
              )}
            </Field>

            {/* OT — select si hay opciones */}
            <Field label="OT">
              {hasOts ? (
                <select
                  name="ot"
                  defaultValue={initialData?.ot ?? prefill?.ot ?? ''}
                  className={selectCls}
                >
                  <option value="">Seleccionar OT</option>
                  {options!.ots!.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              ) : (
                <input
                  name="ot"
                  type="text"
                  defaultValue={initialData?.ot ?? prefill?.ot ?? ''}
                  placeholder="Ej. OT-1234"
                  className={inputCls}
                />
              )}
            </Field>

            <Field label="Placa">
              <input
                name="placa"
                type="text"
                defaultValue={initialData?.placa ?? ''}
                placeholder="Ej. KP5419A"
                className={inputCls}
              />
            </Field>

            {/* Región — select si hay opciones */}
            <Field label="Región">
              {hasRegions ? (
                <select
                  name="region"
                  defaultValue={initialData?.region ?? ''}
                  className={selectCls}
                >
                  <option value="">Seleccionar región</option>
                  {options!.regions!.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              ) : (
                <input
                  name="region"
                  type="text"
                  defaultValue={initialData?.region ?? ''}
                  placeholder="Ej. Norte"
                  className={inputCls}
                />
              )}
            </Field>

            {/* CEDIS — select si hay opciones (sin resolver mapping) */}
            <Field label="CEDIS">
              {hasCedis ? (
                <select
                  name="cedisName"
                  defaultValue={initialData?.cedisName ?? prefill?.cedisName ?? ''}
                  className={selectCls}
                >
                  <option value="">Sin mapeo / seleccionar CEDIS</option>
                  {options!.cedisNames!.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              ) : (
                <input
                  name="cedisName"
                  type="text"
                  defaultValue={initialData?.cedisName ?? prefill?.cedisName ?? ''}
                  placeholder="Nombre del CEDIS"
                  className={inputCls}
                />
              )}
            </Field>

            {/* Credentials */}
            <div className="col-span-2 mt-1 border-t border-slate-100 pt-3">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Credenciales de proveedor
              </p>
              <div key={modalKey} className="grid grid-cols-2 gap-x-4 gap-y-3">
                {PROVIDERS.map((prov) => {
                  const isRequired =
                    isT3B &&
                    (T3B_REQUIRED.includes(prov) || T3B_OPTIONAL_GROUP.includes(prov));
                  const isOptGroup = isT3B && T3B_OPTIONAL_GROUP.includes(prov);
                  const { label, helper } = PROVIDER_INFO[prov];
                  return (
                    <CredentialModeField
                      key={prov}
                      providerKey={prov}
                      label={label}
                      helper={helper}
                      value={credMap[prov]}
                      t3bBadge={isRequired ? (isOptGroup ? 'uno de estos' : 'requerido') : undefined}
                    />
                  );
                })}
              </div>
            </div>
          </div>

          {/* Error */}
          {error && (
            <div
              role="alert"
              className="mx-6 mb-2 rounded-md border border-red-200 bg-red-50 px-4 py-2 text-sm text-red-600"
            >
              {error}
            </div>
          )}

          {/* Footer */}
          <div className="flex items-center justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={close}
              className="cursor-pointer px-4 py-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="cursor-pointer rounded-md bg-brand-primary px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-brand-secondary disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : isEdit ? 'Guardar cambios' : 'Crear unidad'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-xs font-medium text-slate-600">{label}</span>
      {children}
    </label>
  );
}

interface CredentialModeFieldProps {
  providerKey: Provider;
  label: string;
  helper: string;
  value?: string;
  t3bBadge?: string;
}

const MODE_LABELS: Record<CredentialMode, string> = {
  'sin-dato': 'Sin dato',
  real: 'Real',
  pendiente: 'Pendiente',
  'no-tiene': 'NO TIENE',
  'x-instalar': 'x instalar',
};

const SPECIAL_PREVIEW: Partial<Record<CredentialMode, string>> = {
  pendiente: 'Pendiente',
  'no-tiene': 'NO TIENE',
  'x-instalar': 'x instalar',
};

function CredentialModeField({ providerKey, label, helper, value, t3bBadge }: CredentialModeFieldProps) {
  const initial = parseCredentialMode(value);
  const [mode, setMode] = useState<CredentialMode>(initial.mode);
  const [realValue, setRealValue] = useState(initial.realValue);

  const serialized = serializeCredentialValue(mode, realValue);
  const preview = SPECIAL_PREVIEW[mode];

  return (
    <div className={`rounded-lg border p-3 ${t3bBadge ? 'border-brand-primary/30 bg-brand-primary/5' : 'border-slate-200 bg-slate-50'}`}>
      {/* Hidden input — único campo con name que llega al action */}
      <input type="hidden" name={providerKey} value={serialized} />

      {/* Header */}
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[10px] font-bold uppercase tracking-wider text-slate-600">{label}</span>
        <div className="flex items-center gap-1.5">
          <span className="rounded bg-slate-200 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-500">{helper}</span>
          {t3bBadge && (
            <span className="rounded bg-brand-primary/20 px-1.5 py-0.5 text-[9px] font-semibold text-brand-primary uppercase tracking-wider">
              {t3bBadge}
            </span>
          )}
        </div>
      </div>

      {/* Mode select */}
      <div className="space-y-2">
        <div>
          <label htmlFor={`${providerKey}-mode`} className="mb-1 block text-[11px] font-medium text-slate-500">
            Estado
          </label>
          <select
            id={`${providerKey}-mode`}
            value={mode}
            onChange={(e) => setMode(e.target.value as CredentialMode)}
            className={selectCls}
          >
            {(Object.keys(MODE_LABELS) as CredentialMode[]).map((m) => (
              <option key={m} value={m}>{MODE_LABELS[m]}</option>
            ))}
          </select>
        </div>

        {/* Real value input */}
        {mode === 'real' && (
          <div>
            <label htmlFor={`${providerKey}-val`} className="mb-1 block text-[11px] font-medium text-slate-500">
              {helper}
            </label>
            <input
              id={`${providerKey}-val`}
              type="text"
              value={realValue}
              onChange={(e) => setRealValue(e.target.value)}
              placeholder={`Ej. ${helper === 'MSISDN' ? '5215512345678' : helper === 'ESN' ? '0x00A1B2C3' : helper}`}
              className={t3bBadge ? reqInputCls : inputCls}
              autoComplete="off"
            />
          </div>
        )}

        {/* Preview for special modes */}
        {preview && (
          <div className="flex items-center gap-1.5 rounded border border-slate-200 bg-white px-2.5 py-1.5">
            <span className="text-[10px] text-slate-400">Se guardará:</span>
            <code className="text-[11px] font-semibold text-slate-700">&ldquo;{preview}&rdquo;</code>
          </div>
        )}
      </div>
    </div>
  );
}
