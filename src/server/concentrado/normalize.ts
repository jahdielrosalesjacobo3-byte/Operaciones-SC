import { calcConcentradoSubtotal } from '@/server/analytics/concentrado';
import { nullableText } from '@/shared/utils/text';

export function normalizeText(value: string | null | undefined): string | null {
  return nullableText(value);
}

export function normalizeOds(value: string): string {
  return value.trim();
}

export function normalizeStatus(value: string | null | undefined): string | null {
  if (!value) return null;
  const clean = value.trim();
  if (/cobro/i.test(clean)) return 'Cobro';
  if (/garant[ií]a/i.test(clean)) return 'Garantia';
  return clean || null;
}

export function calcSubtotal(viaticos: number, servicioTotal: number, equipoTotal: number): number {
  return calcConcentradoSubtotal(viaticos, servicioTotal, equipoTotal);
}
