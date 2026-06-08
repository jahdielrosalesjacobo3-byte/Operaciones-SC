export const VALID_PAGE_SIZES = [20, 50, 100] as const;
export type ValidPageSize = (typeof VALID_PAGE_SIZES)[number];

export function parsePageSize(raw?: number): ValidPageSize {
  return (VALID_PAGE_SIZES as readonly number[]).includes(raw ?? 0)
    ? (raw as ValidPageSize)
    : 20;
}

export function buildPaginationMeta(
  total: number,
  rawPage: number | undefined,
  pageSize: ValidPageSize,
): { page: number; totalPages: number; skip: number; take: number } {
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const safePage = !rawPage || isNaN(rawPage) ? 1 : rawPage;
  const page = Math.min(Math.max(1, safePage), totalPages);
  return { page, totalPages, skip: (page - 1) * pageSize, take: pageSize };
}
