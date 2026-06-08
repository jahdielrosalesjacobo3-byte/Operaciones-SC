'use client';

import { useEffect } from 'react';

export default function DashboardError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <div className="flex h-[68px] flex-shrink-0 items-center border-b border-slate-200 bg-white px-6">
        <h1 className="font-heading text-[17px] font-bold text-brand-text">Dashboard</h1>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <div className="max-w-md text-center">
          <p className="text-sm font-medium text-gray-600">
            No se pudieron cargar los indicadores del dashboard.
          </p>
          <p className="mt-1 text-xs text-gray-500">
            Puede ser un problema temporal con la base de datos. Reintenta o consulta los módulos directamente desde el menú lateral.
          </p>
        </div>
        <button
          onClick={reset}
          className="cursor-pointer rounded-lg bg-brand-primary px-4 py-2 text-sm text-white transition-colors duration-150 hover:bg-brand-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
        >
          Reintentar carga
        </button>
      </div>
    </div>
  );
}
