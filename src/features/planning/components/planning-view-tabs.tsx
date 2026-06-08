interface PlanningViewTabsProps {
  active: string;
}

export function PlanningViewTabs({ active }: PlanningViewTabsProps) {
  return (
    <div className="flex items-end border-b border-slate-200 bg-white px-6">
      <ViewTab label="Grid" active={active === 'grid'} />
      <ViewTab label="Gantt" soon />
      <ViewTab label="Kanban" soon />
      <ViewTab label="Calendario" soon />
    </div>
  );
}

interface ViewTabProps {
  label: string;
  active?: boolean;
  soon?: boolean;
}

function ViewTab({ label, active, soon }: ViewTabProps) {
  if (active) {
    return (
      <div className="flex h-10 select-none items-center gap-1.5 border-b-2 border-brand-primary px-4 text-[13px] font-semibold text-brand-primary">
        {label}
      </div>
    );
  }

  return (
    <div
      className="flex h-10 cursor-not-allowed select-none items-center gap-1.5 px-4 text-[13px] text-slate-400"
      title="Próximamente"
    >
      {label}
      {soon && (
        <span className="rounded-full bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-slate-400">
          pronto
        </span>
      )}
    </div>
  );
}
