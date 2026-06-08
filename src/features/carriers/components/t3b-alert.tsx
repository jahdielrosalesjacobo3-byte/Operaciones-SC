'use client';

import { useState } from 'react';
import { CarrierUnitModal, type CarrierUnitData, type CarrierModalOptions } from './carrier-unit-modal';

interface T3bPendingItem {
  numOds: string | null;
  actividad: string | null;
  cedis: string | null;
  semana: string | null;
}

interface T3bCarrierGap extends CarrierUnitData {
  missingProviders: string[];
}

interface T3bAlertProps {
  pendingRegistration: T3bPendingItem[];
  incompleteUnits: T3bCarrierGap[];
  options?: CarrierModalOptions;
}

export function T3bAlert({ pendingRegistration, incompleteUnits, options }: T3bAlertProps) {
  const [expanded, setExpanded] = useState(false);

  const total = pendingRegistration.length + incompleteUnits.length;
  if (total === 0) return null;

  const isUrgent = pendingRegistration.length >= 3;

  const borderCls = isUrgent
    ? 'border-red-300 bg-red-50'
    : 'border-amber-200 bg-amber-50';

  const titleCls = isUrgent ? 'text-red-700' : 'text-amber-700';
  const btnCls = isUrgent
    ? 'text-red-600 hover:text-red-900'
    : 'text-amber-600 hover:text-amber-900';

  return (
    <div className={`mb-5 rounded-xl border ${borderCls} overflow-hidden`}>
      {/* Header row */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2.5">
          <svg
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className={`h-4 w-4 flex-shrink-0 ${isUrgent ? 'text-red-500' : 'text-amber-500'}`}
          >
            <path d="M10.29 3.86L1.82 18a2 2 0 0 0 1.71 3h16.94a2 2 0 0 0 1.71-3L13.71 3.86a2 2 0 0 0-3.42 0z" />
            <line x1="12" y1="9" x2="12" y2="13" />
            <line x1="12" y1="17" x2="12.01" y2="17" />
          </svg>

          <span className={`text-sm font-semibold ${titleCls}`}>
            {isUrgent
              ? `${pendingRegistration.length} instalaciones T3B pendientes de carriers`
              : `Pendientes T3B — ${total} elemento${total !== 1 ? 's' : ''} sin carriers completos`}
          </span>

          {isUrgent && (
            <span className="rounded-full bg-red-500 px-2 py-0.5 text-[10px] font-bold text-white">
              OBLIGATORIO
            </span>
          )}

          <span className="text-[11px] text-slate-400">
            Cada instalación T3B requiere: Altan + Globalstar + Orion o Multicarrier
          </span>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className={`text-xs font-medium transition-colors cursor-pointer ${btnCls}`}
        >
          {expanded ? 'Ocultar' : 'Ver detalles'}
        </button>
      </div>

      {/* Expanded body */}
      {expanded && (
        <div className="border-t border-current/10 space-y-4 px-4 py-3">

          {/* Pending registration — no carrier unit exists */}
          {pendingRegistration.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Sin unidad carrier registrada ({pendingRegistration.length})
              </p>
              <div className="space-y-1.5">
                {pendingRegistration.map((item) => (
                  <div
                    key={item.numOds}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {item.numOds}
                        </span>
                        {item.actividad && (
                          <span className="truncate text-xs text-slate-500">
                            {item.actividad}
                          </span>
                        )}
                      </div>
                      <div className="mt-0.5 flex gap-3">
                        {item.cedis && (
                          <span className="text-[11px] text-slate-400">{item.cedis}</span>
                        )}
                        {item.semana && (
                          <span className="text-[11px] text-slate-400">{item.semana}</span>
                        )}
                      </div>
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      <CarrierUnitModal
                        prefill={{ cliente: 'T3B', cedisName: item.cedis ?? undefined }}
                        options={options}
                        triggerLabel="Registrar carriers"
                        triggerClassName="inline-flex cursor-pointer items-center rounded-md bg-brand-primary px-3 py-1.5 text-[11px] font-semibold text-white transition-colors hover:bg-brand-secondary"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Incomplete units — carrier unit exists but missing credentials */}
          {incompleteUnits.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Credenciales incompletas ({incompleteUnits.length})
              </p>
              <div className="space-y-1.5">
                {incompleteUnits.map((unit) => (
                  <div
                    key={unit.id}
                    className="flex items-center justify-between rounded-lg border border-slate-200 bg-white px-3 py-2.5"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-xs font-semibold text-slate-700">
                          {unit.idUnidad}
                        </span>
                        {unit.ot && (
                          <span className="text-[11px] text-slate-400">OT: {unit.ot}</span>
                        )}
                      </div>
                      <div className="mt-1 flex flex-wrap gap-1">
                        {unit.missingProviders.map((p) => (
                          <span
                            key={p}
                            className="rounded px-1.5 py-0.5 text-[10px] font-semibold bg-red-100 text-red-600 border border-red-200"
                          >
                            Falta {p}
                          </span>
                        ))}
                      </div>
                    </div>
                    <div className="ml-4 flex-shrink-0">
                      <CarrierUnitModal
                        initialData={unit}
                        options={options}
                        triggerLabel="Completar"
                        triggerClassName="inline-flex cursor-pointer items-center rounded-md border border-amber-300 bg-amber-50 px-3 py-1.5 text-[11px] font-semibold text-amber-700 transition-colors hover:bg-amber-100"
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
