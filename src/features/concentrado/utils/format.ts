export function formatConcentradoCurrency(value: number): string {
  return value.toLocaleString('es-MX', {
    style: 'currency',
    currency: 'MXN',
    maximumFractionDigits: 0,
  });
}

export function formatConcentradoDate(value: string | null): string {
  if (!value) return '—';

  return new Date(value).toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export const inputClassName =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

export const selectClassName =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition-colors focus:border-blue-500 focus:outline-none';

export const tableHeadClassName =
  'whitespace-nowrap px-3 py-2.5 text-left text-[10px] font-semibold uppercase tracking-wide text-slate-500';

export const tableCellClassName =
  'whitespace-nowrap px-3 py-2.5 text-[13px] text-slate-700';

export const tableMutedCellClassName =
  'whitespace-nowrap px-3 py-2.5 text-[13px] text-slate-400';
