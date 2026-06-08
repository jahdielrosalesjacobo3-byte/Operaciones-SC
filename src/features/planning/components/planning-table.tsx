'use client';

import { useState, useTransition } from 'react';
import { Trash2 } from 'lucide-react';
import { useRouter } from 'next/navigation';

import { deletePlanningAction } from '@/server/planning/actions';
import { formatIsoDate } from '@/shared/utils/date';

import { PLANNING_PRIORITY_COLOR } from '../constants/planning-status';
import { PlanningStatusBadge } from './planning-status-badge';
import { NuevaPlaneacionModal } from './nueva-planeacion-modal';

interface PlanningRecord {
  id: number;
  numOds: string | null;
  actividad: string | null;
  cedis: string | null;
  ciudad: string | null;
  estado: string | null;
  fechaPlaneada: Date | null;
  semana: string | null;
  prioridad: string | null;
  responsable: string | null;
  apoyo: string | null;
  vehiculo: string | null;
  status: string;
  observaciones: string | null;
}

interface PlanningTableProps {
  records: PlanningRecord[];
  technicians: { id: number; name: string }[];
  cedisList: {
    id: number;
    name: string;
    municipality: string | null;
    state: string | null;
  }[];
  vehicles: { id: number; name: string; plate: string | null }[];
  nextOds?: string;
}

const EMPTY_VALUE = '—';

export function PlanningTable({
  records,
  technicians,
  cedisList,
  vehicles,
  nextOds,
}: PlanningTableProps) {
  const router = useRouter();
  const [tableRecords, setTableRecords] = useState(records);
  const [pendingDeleteId, setPendingDeleteId] = useState<number | null>(null);
  const [isPending, startTransition] = useTransition();

  const thClassName =
    'whitespace-nowrap px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-500 select-none';
  const tdClassName = 'whitespace-nowrap px-3 py-2.5 text-[13px] text-slate-700';
  const tdMutedClassName =
    'whitespace-nowrap px-3 py-2.5 text-[13px] text-slate-400';

  function handleDelete(recordId: number) {
    if (!confirm('¿Eliminar esta fila de planeación?')) return;

    const previousRecords = tableRecords;

    setPendingDeleteId(recordId);
    setTableRecords((current) => current.filter((record) => record.id !== recordId));

    startTransition(async () => {
      const formData = new FormData();
      formData.set('id', String(recordId));

      try {
        await deletePlanningAction(formData);
        router.refresh();
      } catch {
        setTableRecords(previousRecords);
        window.alert('No se pudo eliminar la fila.');
      } finally {
        setPendingDeleteId(null);
      }
    });
  }

  return (
    <div className="overflow-x-auto">
      <table className="min-w-max w-full border-collapse">
        <thead>
          <tr className="border-b border-slate-200 bg-slate-50">
            <th className="w-10 px-3 py-2.5" />
            <th className="w-8 px-2 py-2.5 text-center text-[10px] font-semibold text-slate-400">
              #
            </th>
            <th className={`${thClassName} min-w-[180px] border-r border-slate-200`}>
              Actividad
            </th>
            <th className={`${thClassName} w-[96px]`}>ODS</th>
            <th className={`${thClassName} w-[110px]`}>CEDIS</th>
            <th className={`${thClassName} w-[120px]`}>Ciudad / Edo.</th>
            <th className={`${thClassName} w-[110px]`}>Responsable</th>
            <th className={`${thClassName} w-[90px]`}>Apoyo</th>
            <th className={`${thClassName} w-[90px]`}>Vehículo</th>
            <th className={`${thClassName} w-[90px]`}>Inicio</th>
            <th className={`${thClassName} w-[76px]`}>Semana</th>
            <th className={`${thClassName} w-[150px]`}>Estatus</th>
            <th className={`${thClassName} w-[72px]`}>Prioridad</th>
            <th className={`${thClassName} min-w-[160px]`}>Observaciones</th>
            <th className={`${thClassName} w-[88px] text-center`}>Acciones</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {tableRecords.length === 0 ? (
            <tr>
              <td className="px-6 py-8 text-center text-sm text-slate-400" colSpan={15}>
                Sin planeaciones registradas.
              </td>
            </tr>
          ) : (
            tableRecords.map((record, index) => (
              <tr key={record.id} className="group transition-colors hover:bg-slate-50">
                <td className="px-3 py-2.5 text-center">
                  <input
                    type="checkbox"
                    className="h-3.5 w-3.5 cursor-pointer rounded accent-blue-600"
                  />
                </td>
                <td className="px-2 py-2.5 text-center text-[11px] tabular-nums text-slate-300">
                  {index + 1}
                </td>
                <td className={`${tdClassName} max-w-[200px] border-r border-slate-100 font-medium`}>
                  <span className="block truncate">{record.actividad ?? EMPTY_VALUE}</span>
                </td>
                <td className={tdMutedClassName}>{record.numOds ?? EMPTY_VALUE}</td>
                <td className={tdClassName}>{record.cedis ?? EMPTY_VALUE}</td>
                <td className={tdClassName}>
                  {[record.ciudad, record.estado].filter(Boolean).join(' / ') || EMPTY_VALUE}
                </td>
                <td className={tdClassName}>{record.responsable ?? EMPTY_VALUE}</td>
                <td className={tdMutedClassName}>{record.apoyo ?? EMPTY_VALUE}</td>
                <td className={tdMutedClassName}>{record.vehiculo ?? EMPTY_VALUE}</td>
                <td className={tdMutedClassName}>{formatIsoDate(record.fechaPlaneada)}</td>
                <td className={tdMutedClassName}>{record.semana ?? EMPTY_VALUE}</td>
                <td className="px-3 py-2.5">
                  <PlanningStatusBadge status={record.status} />
                </td>
                <td
                  className={`px-3 py-2.5 text-[12px] ${PLANNING_PRIORITY_COLOR[record.prioridad ?? ''] ?? 'text-slate-400'}`}
                >
                  {record.prioridad ?? EMPTY_VALUE}
                </td>
                <td className={`${tdMutedClassName} max-w-[200px]`}>
                  <span className="block truncate">{record.observaciones ?? EMPTY_VALUE}</span>
                </td>
                <td className="px-3 py-2.5 text-center">
                  <button
                    type="button"
                    onClick={() => handleDelete(record.id)}
                    disabled={isPending && pendingDeleteId === record.id}
                    title="Eliminar fila"
                    aria-label="Eliminar fila"
                    className="inline-flex h-7 items-center justify-center rounded-md px-2 text-slate-400 opacity-0 transition-colors hover:bg-red-50 hover:text-red-500 focus-visible:opacity-100 group-hover:opacity-100 disabled:cursor-not-allowed disabled:opacity-100 disabled:text-slate-300"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>

      <div className="flex items-center border-t border-slate-100 bg-slate-50/50 px-[60px] py-2 transition-colors hover:bg-slate-50">
        <NuevaPlaneacionModal
          variant="compact"
          technicians={technicians}
          cedisList={cedisList}
          vehicles={vehicles}
          nextOds={nextOds}
        />
      </div>
    </div>
  );
}
