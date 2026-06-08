'use client';

export default function MantenimientosError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  console.error(error);

  return (
    <div className="flex flex-1 flex-col overflow-hidden bg-brand-bg">
      <div className="flex h-[68px] flex-shrink-0 items-center border-b border-slate-200 bg-white px-6">
        <h1 className="font-heading text-[17px] font-bold text-brand-text">Mantenimientos</h1>
      </div>
      <div className="flex flex-1 flex-col items-center justify-center gap-4 p-8">
        <p className="text-sm font-medium text-gray-600">No se pudo cargar mantenimientos.</p>
        <button
          onClick={reset}
          className="rounded-lg bg-brand-primary px-4 py-2 text-sm text-white hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
