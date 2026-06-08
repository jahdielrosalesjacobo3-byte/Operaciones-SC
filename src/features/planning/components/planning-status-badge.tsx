import {
  PLANNING_STATUS_BADGE,
  PLANNING_STATUS_LABEL,
} from '@/features/planning/constants/planning-status';

interface PlanningStatusBadgeProps {
  status: string;
}

export function PlanningStatusBadge({
  status,
}: PlanningStatusBadgeProps) {
  return (
    <span
      className={`inline-flex whitespace-nowrap rounded-full px-2 py-0.5 text-[11px] font-semibold ${PLANNING_STATUS_BADGE[status] ?? 'bg-slate-100 text-slate-500'}`}
    >
      {PLANNING_STATUS_LABEL[status] ?? status}
    </span>
  );
}
