import { describe, it, expect } from 'vitest';
import { parseDateOnlyParam, buildFechaRangeFilter } from './date';

describe('parseDateOnlyParam', () => {
  it('accepts a valid YYYY-MM-DD string', () => {
    expect(parseDateOnlyParam('2026-05-01')).toBe('2026-05-01');
  });

  it('trims whitespace', () => {
    expect(parseDateOnlyParam('  2026-05-01 ')).toBe('2026-05-01');
  });

  it('rejects empty, undefined and malformed values', () => {
    expect(parseDateOnlyParam(undefined)).toBeUndefined();
    expect(parseDateOnlyParam('')).toBeUndefined();
    expect(parseDateOnlyParam('01/05/2026')).toBeUndefined();
    expect(parseDateOnlyParam('2026-5-1')).toBeUndefined();
    expect(parseDateOnlyParam('not-a-date')).toBeUndefined();
  });

  it('rejects impossible calendar dates', () => {
    expect(parseDateOnlyParam('2026-13-01')).toBeUndefined();
  });
});

describe('buildFechaRangeFilter', () => {
  it('returns undefined without desde/hasta', () => {
    expect(buildFechaRangeFilter()).toBeUndefined();
    expect(buildFechaRangeFilter(undefined, undefined)).toBeUndefined();
  });

  it('builds gte for desde at UTC midnight', () => {
    const f = buildFechaRangeFilter('2026-05-01');
    expect(f?.gte?.toISOString()).toBe('2026-05-01T00:00:00.000Z');
    expect(f?.lt).toBeUndefined();
  });

  it('builds lt for hasta as the next UTC day (inclusive end)', () => {
    const f = buildFechaRangeFilter(undefined, '2026-05-31');
    expect(f?.lt?.toISOString()).toBe('2026-06-01T00:00:00.000Z');
    expect(f?.gte).toBeUndefined();
  });

  it('handles month and year rollover on hasta', () => {
    expect(buildFechaRangeFilter(undefined, '2026-12-31')?.lt?.toISOString()).toBe(
      '2027-01-01T00:00:00.000Z',
    );
  });

  it('builds full range with both bounds', () => {
    const f = buildFechaRangeFilter('2026-01-01', '2026-03-31');
    expect(f?.gte?.toISOString()).toBe('2026-01-01T00:00:00.000Z');
    expect(f?.lt?.toISOString()).toBe('2026-04-01T00:00:00.000Z');
  });
});
