import { TechnicianPlanningRow } from '@/server/technicians/queries';

function n(v: number): string {
  return v.toLocaleString('es-MX');
}

const ACTIVE_BADGE = 'bg-emerald-100 text-emerald-700';
const INACTIVE_BADGE = 'bg-slate-100 text-slate-500';

function TechRow({ tech }: { tech: TechnicianPlanningRow }) {
  return (
    <tr
      key={tech.id}
      className={`hover:bg-gray-50 transition-colors duration-150 ${!tech.active ? 'opacity-60' : ''}`}
    >
      <td className="py-3 px-4">
        <p className="text-sm font-semibold text-brand-text leading-snug">{tech.name}</p>
        {tech.specialty && (
          <p className="text-xs text-gray-400 mt-0.5">{tech.specialty}</p>
        )}
        {tech.baseCedis && (
          <p className="text-xs text-indigo-400 mt-0.5">{tech.baseCedis}</p>
        )}
      </td>
      <td className="py-3 px-3 text-center">
        <span
          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${
            tech.active ? ACTIVE_BADGE : INACTIVE_BADGE
          }`}
        >
          {tech.active ? 'Activo' : 'Inactivo'}
        </span>
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums font-bold text-brand-text font-heading">
        {n(tech.totalPlaneaciones)}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-gray-600">
        {n(tech.comoTecnico1)}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-gray-600">
        {n(tech.comoApoyo)}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-slate-500">
        {tech.pendientes > 0 ? n(tech.pendientes) : <span className="text-gray-300">—</span>}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-blue-600">
        {tech.enPlaneacion > 0 ? n(tech.enPlaneacion) : <span className="text-gray-300">—</span>}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-amber-600">
        {tech.planeadas > 0 ? n(tech.planeadas) : <span className="text-gray-300">—</span>}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-emerald-600 font-semibold">
        {tech.listasParaEjecutar > 0 ? n(tech.listasParaEjecutar) : (
          <span className="text-gray-300 font-normal">—</span>
        )}
      </td>
      <td className="py-3 px-3 text-sm text-right tabular-nums text-red-500">
        {tech.bloqueadas > 0 ? n(tech.bloqueadas) : <span className="text-gray-300">—</span>}
      </td>
      <td className="py-3 px-4">
        {tech.cedisAsignados.length === 0 ? (
          <span className="text-xs text-gray-300">—</span>
        ) : (
          <div className="flex flex-wrap gap-1">
            {tech.cedisAsignados.slice(0, 3).map((c) => (
              <span
                key={c}
                className="inline-block bg-indigo-50 text-indigo-600 text-[10px] font-medium px-1.5 py-0.5 rounded-md truncate max-w-[100px]"
                title={c}
              >
                {c}
              </span>
            ))}
            {tech.cedisAsignados.length > 3 && (
              <span
                className="inline-block bg-gray-100 text-gray-500 text-[10px] font-medium px-1.5 py-0.5 rounded-md"
                title={tech.cedisAsignados.slice(3).join(', ')}
              >
                +{tech.cedisAsignados.length - 3}
              </span>
            )}
          </div>
        )}
      </td>
      <td className="py-3 px-4 text-xs text-gray-500 tabular-nums whitespace-nowrap">
        {tech.proximaFecha ?? <span className="text-gray-300">—</span>}
      </td>
    </tr>
  );
}

interface TechniciansTableProps {
  rows: TechnicianPlanningRow[];
  q: string | undefined;
}

export function TechniciansTable({ rows, q }: TechniciansTableProps) {
  if (rows.length === 0) {
    return (
      <div className="bg-white rounded-xl border border-gray-200 p-16 text-center shadow-sm">
        <p className="text-gray-400 text-sm">
          {q
            ? `Sin técnicos que coincidan con "${q}".`
            : 'No hay técnicos registrados. Agrégalos desde Catálogos.'}
        </p>
        {!q && (
          <a
            href="/catalogos"
            className="inline-block mt-4 text-sm font-semibold text-brand-primary hover:text-brand-secondary"
          >
            Ir a Catálogos →
          </a>
        )}
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border border-gray-200 shadow-sm overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b border-gray-200 bg-gray-50">
              <th className="text-left py-3 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wide">Técnico</th>
              <th className="py-3 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide text-center">Estado</th>
              <th className="py-3 px-3 text-xs font-semibold text-gray-500 uppercase tracking-wide text-right">Total</th>
              <th className="py-3 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide text-right">Resp.</th>
              <th className="py-3 px-3 text-xs font-semibold text-gray-400 uppercase tracking-wide text-right">Apoyo</th>
              <th className="py-3 px-3 text-xs font-semibold text-slate-400 uppercase tracking-wide text-right">Pend.</th>
              <th className="py-3 px-3 text-xs font-semibold text-blue-400 uppercase tracking-wide text-right">En plan.</th>
              <th className="py-3 px-3 text-xs font-semibold text-amber-400 uppercase tracking-wide text-right">Plan.</th>
              <th className="py-3 px-3 text-xs font-semibold text-emerald-500 uppercase tracking-wide text-right">Listo</th>
              <th className="py-3 px-3 text-xs font-semibold text-red-400 uppercase tracking-wide text-right">Bloq.</th>
              <th className="py-3 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wide">CEDIS asignados</th>
              <th className="py-3 px-4 text-xs font-semibold text-gray-400 uppercase tracking-wide">Próxima fecha</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {rows.map((tech) => (
              <TechRow key={tech.id} tech={tech} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
