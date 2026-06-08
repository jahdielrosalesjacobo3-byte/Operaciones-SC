import type { CedisMonthlyRow } from '@/server/cedis/queries';
import { formatInteger } from '@/shared/utils/number';

interface CedisMonthlySeriesTableProps {
  cedis: string;
  year: number;
  rows: CedisMonthlyRow[];
}

export function CedisMonthlySeriesTable({
  cedis,
  year,
  rows,
}: CedisMonthlySeriesTableProps) {
  const maxTotal = Math.max(...rows.map((row) => row.total), 1);

  return (
    <div className="mt-8">
      <div className="mb-4">
        <h2 className="mb-1 text-base font-semibold text-gray-700">
          Evolución mensual · {cedis} · {year}
        </h2>
        <p className="text-xs text-gray-400">
          Mantenimientos e instalaciones por mes
        </p>
      </div>
      <div className="overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200 bg-gray-50">
                <th className="w-28 px-4 py-3 text-left text-xs font-semibold uppercase tracking-wide text-gray-400">
                  Mes
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-blue-500">
                  Mant.
                </th>
                <th className="px-4 py-3 text-right text-xs font-semibold uppercase tracking-wide text-emerald-500">
                  Inst.
                </th>
                <th className="min-w-[160px] px-4 py-3 text-xs font-semibold uppercase tracking-wide text-gray-600">
                  Total
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {rows.map((row) => (
                <tr key={row.mes} className="hover:bg-gray-50">
                  <td className="px-4 py-2.5 text-sm font-medium capitalize text-gray-700">
                    {row.mesNombre}
                  </td>
                  <td className="px-4 py-2.5 text-right text-sm font-medium tabular-nums text-blue-600">
                    {formatInteger(row.maintenanceCount)}
                  </td>
                  <td className="px-4 py-2.5 text-right text-sm font-medium tabular-nums text-emerald-600">
                    {formatInteger(row.installationCount)}
                  </td>
                  <td className="px-4 py-2.5">
                    <div className="flex items-center gap-2">
                      <div className="min-w-[40px] flex-1 overflow-hidden rounded-full bg-indigo-100">
                        <div
                          className="h-1.5 rounded-full bg-indigo-500"
                          style={{ width: `${Math.round((row.total / maxTotal) * 100)}%` }}
                        />
                      </div>
                      <span className="w-10 text-right text-sm font-bold tabular-nums text-indigo-700">
                        {formatInteger(row.total)}
                      </span>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
