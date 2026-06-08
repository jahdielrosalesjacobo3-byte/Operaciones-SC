export function toIsoDate(date: Date): string {
  return date.toISOString().slice(0, 10);
}

export function formatShortDate(value: string | Date | null | undefined): string {
  if (!value) return '—';

  const date = typeof value === 'string' ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return '—';

  return date.toLocaleDateString('es-MX', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function formatIsoDate(value: Date | null | undefined): string {
  if (!value) return '—';
  return toIsoDate(value);
}

// ── Rango de fechas para filtros URL (desde/hasta) ────────────────────────────

const DATE_ONLY_RE = /^\d{4}-\d{2}-\d{2}$/;

/** Valida un search param de fecha (YYYY-MM-DD). Devuelve el string normalizado o undefined. */
export function parseDateOnlyParam(value?: string): string | undefined {
  const trimmed = value?.trim();
  if (!trimmed || !DATE_ONLY_RE.test(trimmed)) return undefined;
  const parsed = new Date(`${trimmed}T00:00:00.000Z`);
  return Number.isNaN(parsed.getTime()) ? undefined : trimmed;
}

/**
 * Construye el filtro Prisma para `fecha` a partir de desde/hasta (YYYY-MM-DD).
 * `hasta` es inclusivo: se traduce a `lt` del día siguiente (UTC, como se importan las fechas).
 * Devuelve undefined si no hay rango.
 */
export function buildFechaRangeFilter(
  desde?: string,
  hasta?: string,
): { gte?: Date; lt?: Date } | undefined {
  const filter: { gte?: Date; lt?: Date } = {};
  if (desde) filter.gte = new Date(`${desde}T00:00:00.000Z`);
  if (hasta) {
    const next = new Date(`${hasta}T00:00:00.000Z`);
    next.setUTCDate(next.getUTCDate() + 1);
    filter.lt = next;
  }
  return filter.gte || filter.lt ? filter : undefined;
}
