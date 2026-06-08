import type {
  MonthlyTrendRow,
  ServiceVisitPerformance,
} from '@/server/stats';

export interface TrendMonthRow {
  mes: number;
  mesNombre: string;
  rPrev?: MonthlyTrendRow;
  rCurr?: MonthlyTrendRow;
}

const MONTH_NAMES_ES: Record<number, string> = {
  1: 'enero', 2: 'febrero', 3: 'marzo', 4: 'abril',
  5: 'mayo', 6: 'junio', 7: 'julio', 8: 'agosto',
  9: 'septiembre', 10: 'octubre', 11: 'noviembre', 12: 'diciembre',
};

export interface DashboardExecutiveSummary {
  // YTD metrics — both years trimmed to comparableMonth
  totalPrevYtd: number;
  totalCurrYtd: number;
  deltaPctYtd: number | null;
  peakPrev: MonthlyTrendRow | null;
  peakCurr: MonthlyTrendRow | null;
  avgPrevYtd: number;
  avgCurrYtd: number;
  // Secondary context
  prevYearFullTotal: number;
  comparableMonth: number; // real-date cutoff (last complete month); 0 if no currYear data
  comparableMonthName: string | null; // Spanish month name; null if no currYear data
  prevYear: number;
  currYear: number;
}

export function buildTrendMonths(
  trend: MonthlyTrendRow[],
  prevYear: number,
  currYear: number,
  comparableMonth: number,
): TrendMonthRow[] {
  const trendMap = new Map<number, TrendMonthRow>();
  const cutoff = comparableMonth > 0 ? comparableMonth : Infinity;

  for (const row of trend) {
    if (row.mes > cutoff) continue;

    const entry = trendMap.get(row.mes) ?? {
      mes: row.mes,
      mesNombre: row.mesNombre,
    };

    if (row.year === prevYear) {
      entry.rPrev = row;
    } else if (row.year === currYear) {
      entry.rCurr = row;
    }

    trendMap.set(row.mes, entry);
  }

  return [...trendMap.values()].sort((a, b) => a.mes - b.mes);
}

export function buildExecutiveSummary(
  trend: MonthlyTrendRow[],
  prevYear: number,
  currYear: number,
  cutoffMonth: number,
): DashboardExecutiveSummary {
  const allPrevRows = trend.filter((row) => row.year === prevYear);
  const allCurrRows = trend.filter((row) => row.year === currYear);

  // comparableMonth = real-date cutoff (last complete month), independent of how far
  // the data import reached; 0 only when there is no currYear data at all
  const comparableMonth = allCurrRows.length > 0 ? cutoffMonth : 0;

  // Trim BOTH years to the same window; fall back to full year when currYear is empty
  const prevYtdRows =
    comparableMonth > 0
      ? allPrevRows.filter((r) => r.mes <= comparableMonth)
      : allPrevRows;

  const currYtdRows =
    comparableMonth > 0
      ? allCurrRows.filter((r) => r.mes <= comparableMonth)
      : allCurrRows;

  const totalPrevYtd = prevYtdRows.reduce((sum, r) => sum + r.total, 0);
  const totalCurrYtd = currYtdRows.reduce((sum, r) => sum + r.total, 0);
  const prevYearFullTotal = allPrevRows.reduce((sum, r) => sum + r.total, 0);
  const deltaPctYtd =
    totalPrevYtd > 0 ? ((totalCurrYtd - totalPrevYtd) / totalPrevYtd) * 100 : null;

  return {
    totalPrevYtd,
    totalCurrYtd,
    deltaPctYtd,
    peakPrev: prevYtdRows.reduce<MonthlyTrendRow | null>(
      (best, row) => (!best || row.total > best.total ? row : best),
      null,
    ),
    peakCurr: currYtdRows.reduce<MonthlyTrendRow | null>(
      (best, row) => (!best || row.total > best.total ? row : best),
      null,
    ),
    avgPrevYtd:
      prevYtdRows.length > 0 ? Math.round(totalPrevYtd / prevYtdRows.length) : 0,
    avgCurrYtd:
      currYtdRows.length > 0 ? Math.round(totalCurrYtd / currYtdRows.length) : 0,
    prevYearFullTotal,
    comparableMonth,
    comparableMonthName: comparableMonth > 0 ? (MONTH_NAMES_ES[comparableMonth] ?? null) : null,
    prevYear,
    currYear,
  };
}

export function getMaxTrendTotal(trend: MonthlyTrendRow[]): number {
  return Math.max(...trend.map((row) => row.total), 1);
}

export function hasPerformanceData(
  performance: ServiceVisitPerformance | null,
): performance is ServiceVisitPerformance {
  return performance !== null;
}
