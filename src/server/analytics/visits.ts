import { toIsoDate } from '@/shared/utils/date';

export interface CedisDateRow {
  cedis: string;
  fecha: Date;
}

export function buildVisitPairSet(rows: readonly CedisDateRow[]): Set<string> {
  const pairSet = new Set<string>();

  for (const row of rows) {
    pairSet.add(`${row.cedis}|${toIsoDate(row.fecha)}`);
  }

  return pairSet;
}

export function countUniqueVisitPairs(rows: readonly CedisDateRow[]): number {
  return buildVisitPairSet(rows).size;
}

export function buildUniqueDatesByCedis(
  rows: readonly CedisDateRow[],
): Map<string, Set<string>> {
  const result = new Map<string, Set<string>>();

  for (const row of rows) {
    if (!result.has(row.cedis)) {
      result.set(row.cedis, new Set());
    }

    result.get(row.cedis)?.add(toIsoDate(row.fecha));
  }

  return result;
}
