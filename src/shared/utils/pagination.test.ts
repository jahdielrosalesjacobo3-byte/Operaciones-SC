import { describe, it, expect } from 'vitest';
import { parsePageSize, buildPaginationMeta } from './pagination';

describe('parsePageSize', () => {
  it('returns 20 for undefined', () => {
    expect(parsePageSize(undefined)).toBe(20);
  });

  it('returns 20 for a valid 20', () => {
    expect(parsePageSize(20)).toBe(20);
  });

  it('returns 50 for a valid 50', () => {
    expect(parsePageSize(50)).toBe(50);
  });

  it('returns 100 for a valid 100', () => {
    expect(parsePageSize(100)).toBe(100);
  });

  it('falls back to 20 for an invalid value', () => {
    expect(parsePageSize(999)).toBe(20);
  });
});

describe('buildPaginationMeta', () => {
  it('keeps totalPages at minimum 1 when total is 0', () => {
    const meta = buildPaginationMeta(0, 1, 20);
    expect(meta.totalPages).toBe(1);
  });

  it('normalizes undefined page to 1', () => {
    const meta = buildPaginationMeta(100, undefined, 20);
    expect(meta.page).toBe(1);
  });

  it('normalizes page 0 to 1', () => {
    const meta = buildPaginationMeta(100, 0, 20);
    expect(meta.page).toBe(1);
  });

  it('clamps page above totalPages to totalPages', () => {
    const meta = buildPaginationMeta(40, 99, 20);
    expect(meta.page).toBe(2);
  });

  it('calculates skip and take correctly', () => {
    const meta = buildPaginationMeta(100, 3, 20);
    expect(meta.skip).toBe(40);
    expect(meta.take).toBe(20);
  });
});
