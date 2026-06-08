export function getCurrentOperationalYear(now?: Date): number {
  return (now ?? new Date()).getFullYear();
}

/**
 * Último mes completo según la fecha real (1-12).
 * En junio devuelve 5 (mayo); el 1 de julio devuelve 6 (junio).
 * En enero no hay mes completo del año en curso: devuelve 1 (enero parcial)
 * como fallback pragmático para no dejar el YTD sin ventana.
 */
export function getLastCompleteMonth(now?: Date): number {
  const month = (now ?? new Date()).getMonth() + 1;
  return Math.max(1, month - 1);
}

export function getOperationalYearRange(now?: Date): number[] {
  const current = getCurrentOperationalYear(now);
  return Array.from({ length: 6 }, (_, i) => current - 5 + i);
}

export function isValidOperationalYear(year: number, now?: Date): boolean {
  return getOperationalYearRange(now).includes(year);
}

export function parseOperationalYear(value: unknown, now?: Date): number {
  const current = getCurrentOperationalYear(now);
  if (value === undefined || value === null || value === '') return current;
  const parsed = typeof value === 'number' ? value : Number.parseInt(String(value), 10);
  if (Number.isNaN(parsed)) return current;
  return isValidOperationalYear(parsed, now) ? parsed : current;
}

export function resolveOperationalYear(rawYear?: string): number {
  return parseOperationalYear(rawYear);
}
