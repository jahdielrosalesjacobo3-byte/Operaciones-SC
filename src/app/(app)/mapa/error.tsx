'use client';

export default function MapaError({ reset }: { reset: () => void }) {
  return (
    <div className="flex-1 overflow-auto bg-brand-bg min-h-screen">
      <div className="p-8">
        <h1 className="text-2xl font-bold text-brand-text font-heading mb-2">Mapa operativo</h1>
        <p className="text-red-500 text-sm mb-4">No se pudo cargar el mapa.</p>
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
