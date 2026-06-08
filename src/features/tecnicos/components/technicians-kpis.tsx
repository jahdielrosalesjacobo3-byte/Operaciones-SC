function n(v: number): string {
  return v.toLocaleString('es-MX');
}

const KPIS = [
  { key: 'totalActive',       label: 'Técnicos activos',    accent: 'border-t-emerald-500', textColor: 'text-emerald-700' },
  { key: 'totalWithPlanning', label: 'Con planeaciones',    accent: 'border-t-indigo-500',  textColor: 'text-indigo-700'  },
  { key: 'totalAssignments',  label: 'Total asignaciones',  accent: 'border-t-violet-500',  textColor: 'text-violet-700'  },
  { key: 'totalListos',       label: 'Listos para ejecutar', accent: 'border-t-amber-500',  textColor: 'text-amber-700'   },
] as const;

interface TechniciansKpisProps {
  totalActive: number;
  totalWithPlanning: number;
  totalAssignments: number;
  totalListos: number;
}

export function TechniciansKpis(props: TechniciansKpisProps) {
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
      {KPIS.map(({ key, label, accent, textColor }) => (
        <div
          key={label}
          className={`bg-white rounded-xl border border-gray-200 shadow-sm p-5 border-t-4 ${accent}`}
        >
          <p className="text-[11px] font-semibold text-gray-400 uppercase tracking-wider mb-3">
            {label}
          </p>
          <p className={`text-2xl font-bold tabular-nums font-heading ${textColor}`}>{n(props[key])}</p>
        </div>
      ))}
    </div>
  );
}
