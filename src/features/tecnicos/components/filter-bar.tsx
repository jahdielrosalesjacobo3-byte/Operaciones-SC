interface FilterBarProps {
  q: string | undefined;
  pageSize: number;
  count: number;
}

export function FilterBar({ q, pageSize, count }: FilterBarProps) {
  return (
    <form method="GET" action="/tecnicos" className="mb-5 flex items-center gap-3">
      <input type="hidden" name="pageSize" value={pageSize !== 20 ? String(pageSize) : ''} />
      <input
        name="q"
        defaultValue={q ?? ''}
        placeholder="Buscar técnico..."
        className="border border-gray-200 rounded-lg px-3 py-2 text-sm bg-white text-gray-800 focus:outline-none focus:ring-2 focus:ring-brand-primary/30 w-64"
      />
      <button
        type="submit"
        className="px-4 py-2 text-sm font-semibold bg-brand-primary text-white rounded-lg hover:bg-brand-secondary transition-colors duration-150 cursor-pointer"
      >
        Buscar
      </button>
      {q && (
        <a
          href="/tecnicos"
          className="px-4 py-2 text-sm text-gray-400 hover:text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
        >
          Limpiar
        </a>
      )}
      <span className="text-xs text-gray-400 ml-1">
        {count} {count === 1 ? 'técnico' : 'técnicos'}
      </span>
    </form>
  );
}
