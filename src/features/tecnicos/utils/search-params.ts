import { z } from 'zod';
import { parsePageSize, ValidPageSize } from '@/shared/utils/pagination';

const schema = z.object({
  q: z
    .string()
    .optional()
    .transform((v) => (v?.trim() ? v.trim() : undefined)),
  page: z
    .string()
    .optional()
    .transform((v) => {
      const n = parseInt(v ?? '', 10);
      return isNaN(n) || n < 1 ? 1 : n;
    }),
  pageSize: z
    .string()
    .optional()
    .transform((v) => parsePageSize(v ? parseInt(v, 10) : undefined)),
});

export interface TecnicosSearchParams {
  q: string | undefined;
  page: number;
  pageSize: ValidPageSize;
}

export function parseTecnicosSearchParams(raw: Record<string, string | string[] | undefined>): TecnicosSearchParams {
  const result = schema.safeParse(raw);
  if (!result.success) return { q: undefined, page: 1, pageSize: 20 };
  return result.data;
}
