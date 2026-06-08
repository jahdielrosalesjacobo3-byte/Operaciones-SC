interface KpiCardProps {
  label: string;
  value: string;
  accent?: string;
}

export function KpiCard({ label, value, accent }: KpiCardProps) {
  return (
    <div className={`bg-white rounded-xl border ${accent ?? 'border-slate-200'} px-4 py-3 min-w-[140px]`}>
      <p className="text-[11px] text-slate-500 mb-0.5">{label}</p>
      <p className="text-[15px] font-bold text-brand-text font-heading truncate">{value}</p>
    </div>
  );
}
