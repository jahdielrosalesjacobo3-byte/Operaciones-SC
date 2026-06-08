import { describe, it, expect } from 'vitest';
import {
  getCurrentOperationalYear,
  getOperationalYearRange,
  isValidOperationalYear,
  parseOperationalYear,
} from './year';

const D = new Date('2026-05-22');

describe('getCurrentOperationalYear', () => {
  it('returns the year of the given date', () => {
    expect(getCurrentOperationalYear(D)).toBe(2026);
  });
});

describe('getOperationalYearRange', () => {
  it('returns 6 years from currentYear-5 to currentYear', () => {
    expect(getOperationalYearRange(D)).toEqual([2021, 2022, 2023, 2024, 2025, 2026]);
  });
});

describe('isValidOperationalYear', () => {
  it('returns true for current year', () => {
    expect(isValidOperationalYear(2026, D)).toBe(true);
  });
  it('returns true for year within range', () => {
    expect(isValidOperationalYear(2025, D)).toBe(true);
    expect(isValidOperationalYear(2021, D)).toBe(true);
  });
  it('returns false for year outside range', () => {
    expect(isValidOperationalYear(2020, D)).toBe(false);
    expect(isValidOperationalYear(2030, D)).toBe(false);
  });
});

describe('parseOperationalYear', () => {
  it('returns current year for undefined', () => {
    expect(parseOperationalYear(undefined, D)).toBe(2026);
  });
  it('parses a valid string year', () => {
    expect(parseOperationalYear('2025', D)).toBe(2025);
  });
  it('returns current year for non-numeric string', () => {
    expect(parseOperationalYear('banana', D)).toBe(2026);
  });
  it('returns current year for out-of-range year', () => {
    expect(parseOperationalYear('2030', D)).toBe(2026);
  });
  it('returns current year for empty string', () => {
    expect(parseOperationalYear('', D)).toBe(2026);
  });
  it('returns current year for null', () => {
    expect(parseOperationalYear(null, D)).toBe(2026);
  });
  it('parses a numeric value directly', () => {
    expect(parseOperationalYear(2024, D)).toBe(2024);
  });
});
