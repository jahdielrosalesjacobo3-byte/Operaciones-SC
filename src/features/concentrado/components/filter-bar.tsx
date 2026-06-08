'use client';

interface FilterBarProps {
  search: string;
  setSearch: (v: string) => void;
  filterCedis: string;
  setFilterCedis: (v: string) => void;
  filterServicio: string;
  setFilterServicio: (v: string) => void;
  filterEstatus: string;
  setFilterEstatus: (v: string) => void;
  filterFacturado: string;
  setFilterFacturado: (v: string) => void;
  cedisOptions: string[];
  servicioOptions: string[];
  resultCount: number;
}

export function FilterBar({
  search, setSearch,
  filterCedis, setFilterCedis,
  filterServicio, setFilterServicio,
  filterEstatus, setFilterEstatus,
  filterFacturado, setFilterFacturado,
  cedisOptions, servicioOptions,
  resultCount,
}: FilterBarProps) {
  const hasFilters = search || filterCedis || filterServicio || filterEstatus || filterFacturado;

  function clearAll() {
    setSearch('');
    setFilterCedis('');
    setFilterServicio('');
    setFilterEstatus('');
    setFilterFacturado('');
  }

  return (
    <div className="flex-shrink-0 bg-white border-y border-slate-200 px-6 py-2.5 flex flex-wrap gap-2 items-center">
      <input
        type="text"
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        placeholder="Buscar ODS / Ticket / Placa…"
        className="h-8 w-56 px-3 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors"
      />
      <select value={filterCedis} onChange={(e) => setFilterCedis(e.target.value)} className="h-8 px-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary transition-colors">
        <option value="">Todos los CEDIS</option>
        {cedisOptions.map((c) => <option key={c} value={c}>{c}</option>)}
      </select>
      <select value={filterServicio} onChange={(e) => setFilterServicio(e.target.value)} className="h-8 px-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary transition-colors">
        <option value="">Todos los servicios</option>
        {servicioOptions.map((s) => <option key={s} value={s}>{s}</option>)}
      </select>
      <select value={filterEstatus} onChange={(e) => setFilterEstatus(e.target.value)} className="h-8 px-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary transition-colors">
        <option value="">Todos los estatus</option>
        <option value="Cobro">Cobro</option>
        <option value="Garantia">Garantia</option>
      </select>
      <select value={filterFacturado} onChange={(e) => setFilterFacturado(e.target.value)} className="h-8 px-2 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary transition-colors">
        <option value="">Facturado: todos</option>
        <option value="true">Facturado: Sí</option>
        <option value="false">Facturado: No</option>
      </select>
      {hasFilters && (
        <button type="button" onClick={clearAll} className="h-8 px-3 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-md transition-colors">
          Limpiar
        </button>
      )}
      <span className="ml-auto text-xs text-slate-400">{resultCount} ODS</span>
    </div>
  );
}
