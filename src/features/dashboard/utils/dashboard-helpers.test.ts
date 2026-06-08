import { describe, it, expect } from 'vitest';
import {
  buildExecutiveSummary,
  buildTrendMonths,
} from './dashboard-helpers';
import type { MonthlyTrendRow } from '@/server/stats';

function row(year: number, mes: number, total: number): MonthlyTrendRow {
  return {
    year,
    mes,
    mesNombre: String(mes),
    maintenances: total,
    installations: 0,
    total,
  };
}

const PREV = 2024;
const CURR = 2025;

// prevYear months 1–12 with total = mes
const prevFull: MonthlyTrendRow[] = Array.from({ length: 12 }, (_, i) =>
  row(PREV, i + 1, i + 1),
);

describe('buildExecutiveSummary', () => {
  it('comparableMonth = cutoffMonth when currYear has data', () => {
    const trend = [...prevFull, row(CURR, 1, 10), row(CURR, 2, 20), row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 5);
    expect(s.comparableMonth).toBe(5);
  });

  it('totalPrevYtd sums only prevYear up to cutoffMonth', () => {
    // cutoff month 4 → prevYear months 1+2+3+4 = 10
    const trend = [...prevFull, row(CURR, 1, 10), row(CURR, 2, 20), row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 4);
    expect(s.totalPrevYtd).toBe(1 + 2 + 3 + 4); // 10
  });

  it('totalCurrYtd sums currYear rows up to cutoffMonth', () => {
    const trend = [...prevFull, row(CURR, 1, 10), row(CURR, 2, 20), row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 4);
    expect(s.totalCurrYtd).toBe(10 + 20 + 40); // 70
  });

  it('trims currYear data beyond cutoffMonth (e.g. partial current month already imported)', () => {
    const trend = [...prevFull, row(CURR, 1, 10), row(CURR, 2, 20), row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 2);
    expect(s.totalCurrYtd).toBe(10 + 20); // month 4 excluded
    expect(s.totalPrevYtd).toBe(1 + 2);
  });

  it('deltaPctYtd calculates % change vs prevYear YTD', () => {
    // prevYtd = 10, currYtd = 70 → delta = (70-10)/10 * 100 = 600
    const trend = [...prevFull, row(CURR, 1, 10), row(CURR, 2, 20), row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 4);
    expect(s.deltaPctYtd).toBeCloseTo(600);
  });

  it('comparableMonthName maps cutoff month 4 to "abril"', () => {
    const trend = [...prevFull, row(CURR, 4, 40)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 4);
    expect(s.comparableMonthName).toBe('abril');
  });

  it('comparableMonth = 0 when currYear has no data', () => {
    const s = buildExecutiveSummary(prevFull, PREV, CURR, 5);
    expect(s.comparableMonth).toBe(0);
  });

  it('comparableMonthName = null when currYear has no data', () => {
    const s = buildExecutiveSummary(prevFull, PREV, CURR, 5);
    expect(s.comparableMonthName).toBeNull();
  });

  it('does not crash when currYear is empty', () => {
    expect(() => buildExecutiveSummary(prevFull, PREV, CURR, 5)).not.toThrow();
  });

  it('prevYtdRows falls back to full prevYear when currYear is empty', () => {
    // When no currYear data, totalPrevYtd = full year sum (1+2+...+12 = 78)
    const s = buildExecutiveSummary(prevFull, PREV, CURR, 5);
    expect(s.totalPrevYtd).toBe(78);
  });

  it('deltaPctYtd is null when prevYearYtd = 0', () => {
    const zeroMonth = row(PREV, 1, 0);
    const trend = [zeroMonth, row(CURR, 1, 50)];
    const s = buildExecutiveSummary(trend, PREV, CURR, 1);
    expect(s.deltaPctYtd).toBeNull();
  });
});

describe('buildTrendMonths', () => {
  it('excludes months > comparableMonth', () => {
    const trend = [
      row(PREV, 1, 10), row(PREV, 5, 50),
      row(CURR, 1, 20), row(CURR, 5, 60),
    ];
    const result = buildTrendMonths(trend, PREV, CURR, 4);
    const months = result.map((r) => r.mes);
    expect(months).not.toContain(5);
  });

  it('includes months <= comparableMonth', () => {
    const trend = [
      row(PREV, 1, 10), row(PREV, 3, 30),
      row(CURR, 1, 20), row(CURR, 3, 40),
    ];
    const result = buildTrendMonths(trend, PREV, CURR, 4);
    const months = result.map((r) => r.mes);
    expect(months).toContain(1);
    expect(months).toContain(3);
  });

  it('returns rows sorted by mes ascending', () => {
    const trend = [
      row(PREV, 3, 30), row(PREV, 1, 10), row(PREV, 2, 20),
    ];
    const result = buildTrendMonths(trend, PREV, CURR, 12);
    const months = result.map((r) => r.mes);
    expect(months).toEqual([...months].sort((a, b) => a - b));
  });

  it('attaches rPrev and rCurr correctly', () => {
    const p1 = row(PREV, 1, 10);
    const c1 = row(CURR, 1, 20);
    const result = buildTrendMonths([p1, c1], PREV, CURR, 12);
    expect(result[0].rPrev).toBe(p1);
    expect(result[0].rCurr).toBe(c1);
  });

  it('when comparableMonth = 0, all months pass through (cutoff = Infinity)', () => {
    const trend = [row(PREV, 6, 60), row(PREV, 12, 120)];
    const result = buildTrendMonths(trend, PREV, CURR, 0);
    const months = result.map((r) => r.mes);
    expect(months).toContain(6);
    expect(months).toContain(12);
  });
});
