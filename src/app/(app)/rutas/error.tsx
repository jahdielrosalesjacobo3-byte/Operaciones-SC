'use client';

export default function RutasError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="max-w-screen-2xl mx-auto p-8">
        <h1 className="text-2xl font-bold text-brand-text font-heading mb-2">Recorridos estimados</h1>
        <p className="text-sm text-red-500 mb-4">No se pudo cargar rutas.</p>
        <button
          onClick={reset}
          className="px-4 py-2 text-sm font-semibold bg-brand-primary text-white rounded-lg hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
        >
          Reintentar
        </button>
      </div>
    </div>
  );
}
