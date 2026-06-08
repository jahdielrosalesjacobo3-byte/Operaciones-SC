import { formatInteger } from '@/shared/utils/number';

interface CedisKpiGridItem {
  label: string;
  value: number;
  sub: string | null;
  accent: string;
  textColor: string;
}

interface CedisKpiGridProps {
  items: CedisKpiGridItem[];
}

export function CedisKpiGrid({ items }: CedisKpiGridProps) {
  return (
    <div className="mb-8 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-7">
      {items.map(({ label, value, sub, accent, textColor }) => (
        <div
          key={label}
          className={`rounded-xl border border-gray-200 border-t-4 bg-white p-4 shadow-sm ${accent}`}
        >
          <p className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">
            {label}
          </p>
          <p className={`font-heading text-2xl font-bold tabular-nums ${textColor}`}>
            {formatInteger(value)}
          </p>
          {sub && <p className="mt-1.5 text-xs text-gray-400">{sub}</p>}
        </div>
      ))}
    </div>
  );
}
