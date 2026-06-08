import { getOperationalYearRange } from '@/shared/utils/year';

interface Props {
  currentYear: number;
  basePath: string;
  otherParams?: Record<string, string>;
}

export function YearToggle({ currentYear, basePath, otherParams = {} }: Props) {
  const years = getOperationalYearRange();
  return (
    <div className="inline-flex max-w-full items-center gap-1 overflow-x-auto bg-gray-100 rounded-lg p-1">
      {years.map((y) => {
        const params = new URLSearchParams({ ...otherParams, year: String(y) });
        const href = `${basePath}?${params.toString()}`;
        const active = y === currentYear;
        return (
          <a
            key={y}
            href={href}
            aria-current={active ? 'page' : undefined}
            className={
              active
                ? 'px-3.5 py-1.5 text-sm font-semibold rounded-md bg-white text-gray-900 shadow-sm focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1'
                : 'px-3.5 py-1.5 text-sm font-medium text-gray-600 hover:text-gray-900 rounded-md transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-1'
            }
          >
            {y}
          </a>
        );
      })}
    </div>
  );
}
