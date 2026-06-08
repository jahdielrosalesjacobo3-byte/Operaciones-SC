'use client';

import { useTransition } from 'react';
import { deleteCarrierUnitAction } from '@/server/carriers/actions';
import { CarrierUnitModal, type CarrierUnitData, type CarrierModalOptions } from './carrier-unit-modal';

export function CarrierRowActions({
  unit,
  options,
}: {
  unit: CarrierUnitData;
  options?: CarrierModalOptions;
}) {
  const [isPending, startTransition] = useTransition();

  function handleDelete() {
    if (
      !window.confirm(
        `¿Eliminar la unidad "${unit.idUnidad}"?\nEsta acción también eliminará sus credenciales y no se puede deshacer.`,
      )
    )
      return;
    startTransition(async () => {
      await deleteCarrierUnitAction(unit.id);
    });
  }

  return (
    <div className="flex items-center gap-0.5">
      <CarrierUnitModal
        initialData={unit}
        options={options}
        triggerAriaLabel="Editar unidad"
        trigger={
          <span
            title="Editar unidad"
            className="inline-flex h-7 w-7 items-center justify-center rounded text-slate-400 transition-colors duration-150 hover:bg-slate-100 hover:text-brand-primary"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="h-3.5 w-3.5"
            >
              <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
              <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
            </svg>
          </span>
        }
      />
      <button
        type="button"
        title="Eliminar unidad"
        aria-label="Eliminar unidad"
        disabled={isPending}
        onClick={handleDelete}
        className="inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded text-slate-400 transition-colors duration-150 hover:bg-red-50 hover:text-red-500 disabled:opacity-40"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-3.5 w-3.5"
        >
          <polyline points="3 6 5 6 21 6" />
          <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6" />
          <path d="M10 11v6M14 11v6" />
          <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2" />
        </svg>
      </button>
    </div>
  );
}
