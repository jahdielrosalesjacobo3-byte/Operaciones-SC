import { z } from 'zod';
import type { TipoFilter } from '@/server/maintenance/queries';
import { parseDateOnlyParam } from '@/shared/utils/date';
import { parsePageSize } from '@/shared/utils/pagination';
import { parseOperationalYear } from '@/shared/utils/year';

const schema = z.object({
  q: z.string().optional(),
  year: z.string().optional(),
  tipo: z.string().optional(),
  cedis: z.string().optional(),
  placa: z.string().optional(),
  desde: z.string().optional(),
  hasta: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
  reincidencias: z.string().optional(),
});

export function parseMaintenanceSearchParams(input: z.input<typeof schema>) {
  const sp = schema.parse(input);

  const query = sp.q?.trim() || undefined;

  const year = parseOperationalYear(sp.year);

  const tipo: TipoFilter =
    sp.tipo === 'correctivo' || sp.tipo === 'preventivo' || sp.tipo === 'otro'
      ? sp.tipo
      : undefined;

  const cedisFilter = sp.cedis?.trim() || undefined;
  const placaFilter = sp.placa?.trim() || undefined;

  const desde = parseDateOnlyParam(sp.desde);
  const hasta = parseDateOnlyParam(sp.hasta);

  const parsedPage = parseInt(sp.page ?? '1', 10);
  const page = isNaN(parsedPage) || parsedPage < 1 ? 1 : parsedPage;

  const pageSize = parsePageSize(sp.pageSize ? parseInt(sp.pageSize, 10) : undefined);

  const reincidencias = sp.reincidencias === 'true' ? true : undefined;

  return { query, year, tipo, cedisFilter, placaFilter, desde, hasta, page, pageSize, reincidencias };
}
