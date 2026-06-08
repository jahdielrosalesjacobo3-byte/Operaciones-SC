import {
  PLANNING_STATUS_KPI,
  PLANNING_STATUS_LABEL,
} from '@/features/planning/constants/planning-status';

interface PlanningStatusCount {
  status: string;
  count: number;
}

interface PlanningKpiGridProps {
  items: PlanningStatusCount[];
  activeStatus?: string;
}

export function PlanningKpiGrid({
  items,
  activeStatus,
}: PlanningKpiGridProps) {
  return (
    <div className="grid grid-cols-2 gap-3 px-6 pb-0 pt-4 sm:grid-cols-3 lg:grid-cols-5">
      {items.map(({ status, count }) => {
        const config = PLANNING_STATUS_KPI[status] ?? {
          accent: 'border-slate-200',
          text: 'text-slate-700',
          sub: '',
        };

        return (
          <a
            key={status}
            href={`/planeacion?status=${status}`}
            className={`block rounded-xl border border-slate-200 border-t-[3px] bg-white p-4 transition-all hover:shadow-md ${config.accent} ${activeStatus === status ? 'ring-2 ring-brand-primary ring-offset-1' : ''}`}
          >
            <p className="mb-2 text-[10px] font-semibold uppercase tracking-wide text-slate-400 leading-tight">
              {PLANNING_STATUS_LABEL[status] ?? status}
            </p>
            <p className={`text-2xl font-bold leading-none tabular-nums ${config.text}`}>
              {count}
            </p>
            <p className="mt-1.5 text-[11px] text-slate-400">{config.sub}</p>
          </a>
        );
      })}
    </div>
  );
}
