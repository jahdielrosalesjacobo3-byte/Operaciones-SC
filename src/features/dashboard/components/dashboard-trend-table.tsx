import type { TrendMonthRow } from '@/features/dashboard/utils/dashboard-helpers';
import { formatInteger } from '@/shared/utils/number';

import { DashboardSectionHeading } from './dashboard-section-heading';

interface DashboardTrendTableProps {
  rows: TrendMonthRow[];
  maxTrend: number;
  prevYear: number;
  currYear: number;
}

const TH_OPEN = 'py-3 text-[10px] font-semibold uppercase tracking-wide text-slate-500';

export function DashboardTrendTable({
  rows,
  maxTrend,
  prevYear,
  currYear,
}: DashboardTrendTableProps) {
  return (
    <section>
      <DashboardSectionHeading
        title={`Tendencia ${prevYear} vs ${currYear}`}
        description="Total de servicios (mantenimientos + instalaciones) por mes"
      />

      <div className="overflow-x-auto">
        <table className="w-full min-w-[760px]" aria-label={`Tendencia mensual de servicios, ${prevYear} vs ${currYear}`}>
          <thead>
            <tr className="border-y border-slate-300/60">
              <th scope="col" className={`w-28 pr-4 text-left ${TH_OPEN}`}>
                Mes
              </th>
              <th scope="col" className={`px-4 text-right ${TH_OPEN}`}>
                {prevYear} Mant.
              </th>
              <th scope="col" className={`px-4 text-right ${TH_OPEN}`}>
                {prevYear} Inst.
              </th>
              <th scope="col" className={`min-w-[140px] px-4 ${TH_OPEN}`}>
                {prevYear} Total
              </th>
              <th scope="col" className={`px-4 text-right ${TH_OPEN}`}>
                {currYear} Mant.
              </th>
              <th scope="col" className={`px-4 text-right ${TH_OPEN}`}>
                {currYear} Inst.
              </th>
              <th scope="col" className={`min-w-[140px] pl-4 ${TH_OPEN}`}>
                {currYear} Total
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-200/70">
            {rows.map(({ mes, mesNombre, rPrev, rCurr }) => (
              <tr key={mes} className="transition-colors duration-100 hover:bg-indigo-50/40">
                <td className="py-2.5 pr-4 text-sm font-medium capitalize text-brand-text">
                  {mesNombre ?? `Mes ${mes}`}
                </td>
                <td className="px-4 py-2.5 text-right text-sm tabular-nums text-slate-500">
                  {rPrev ? formatInteger(rPrev.maintenances) : '—'}
                </td>
                <td className="px-4 py-2.5 text-right text-sm tabular-nums text-slate-500">
                  {rPrev ? formatInteger(rPrev.installations) : '—'}
                </td>
                <td className="px-4 py-2.5">
                  <TrendBar value={rPrev?.total} max={maxTrend} color="bg-blue-500" />
                </td>
                <td className="px-4 py-2.5 text-right text-sm tabular-nums text-slate-500">
                  {rCurr ? formatInteger(rCurr.maintenances) : '—'}
                </td>
                <td className="px-4 py-2.5 text-right text-sm tabular-nums text-slate-500">
                  {rCurr ? formatInteger(rCurr.installations) : '—'}
                </td>
                <td className="py-2.5 pl-4">
                  <TrendBar value={rCurr?.total} max={maxTrend} color="bg-brand-primary" />
                </td>
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={7} className="py-10 text-center text-sm text-slate-500">
                  Sin datos para {prevYear} o {currYear}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}

interface TrendBarProps {
  value?: number;
  max: number;
  color: string;
}

function TrendBar({ value, max, color }: TrendBarProps) {
  if (!value) {
    return <span className="text-sm text-slate-300">—</span>;
  }

  return (
    <div className="flex items-center gap-2">
      <div className="min-w-[40px] flex-1 overflow-hidden rounded-full bg-slate-200/70">
        <div
          className={`h-[5px] rounded-full ${color} opacity-80`}
          style={{ width: `${Math.round((value / max) * 100)}%` }}
        />
      </div>
      <span className="w-10 text-right font-heading text-sm font-bold tabular-nums text-brand-text">
        {formatInteger(value)}
      </span>
    </div>
  );
}
