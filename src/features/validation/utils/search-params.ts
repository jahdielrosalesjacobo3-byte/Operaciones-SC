import { z } from 'zod';
import { parseDateOnlyParam } from '@/shared/utils/date';
import { VALID_PAGE_SIZES, type ValidPageSize } from '@/shared/utils/pagination';
import type { ValidationView, ValidationService, ValidationSection } from '../types';

const VALID_VIEWS: ValidationView[] = ['inventario', 'estado'];
const VALID_SERVICES: ValidationService[] = ['instalacion', 'correctivo', 'preventivo'];
const VALID_SECTIONS: ValidationSection[] = ['captura', 'historial'];

const schema = z.object({
  section: z.string().optional(),
  view: z.string().optional(),
  q: z.string().optional(),
  servicio: z.string().optional(),
  tecnico: z.string().optional(),
  unidad: z.string().optional(),
  ticket: z.string().optional(),
  year: z.string().optional(),
  desde: z.string().optional(),
  hasta: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export function parseValidacionSearchParams(input: z.input<typeof schema>) {
  const sp = schema.parse(input);

  const rawSection = sp.section?.trim();
  const filterSection: ValidationSection = (VALID_SECTIONS as string[]).includes(rawSection ?? '')
    ? (rawSection as ValidationSection)
    : 'captura';

  const rawView = sp.view?.trim();
  const filterView: ValidationView = (VALID_VIEWS as string[]).includes(rawView ?? '')
    ? (rawView as ValidationView)
    : 'inventario';

  const query = sp.q?.trim() || undefined;

  const rawServicio = sp.servicio?.trim();
  const filterServicio: ValidationService | undefined = (VALID_SERVICES as string[]).includes(rawServicio ?? '')
    ? (rawServicio as ValidationService)
    : undefined;

  const filterTecnico = sp.tecnico?.trim() || undefined;
  const filterUnidad = sp.unidad?.trim() || undefined;
  const filterTicket = sp.ticket?.trim() || undefined;

  const rawYear = parseInt(sp.year ?? '', 10);
  const filterYear = isNaN(rawYear) ? undefined : rawYear;

  const filterDesde = parseDateOnlyParam(sp.desde);
  const filterHasta = parseDateOnlyParam(sp.hasta);

  const pageNum = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);

  const rawPageSize = parseInt(sp.pageSize ?? '20', 10);
  const pageSizeNum: ValidPageSize = (VALID_PAGE_SIZES as readonly number[]).includes(rawPageSize)
    ? (rawPageSize as ValidPageSize)
    : 20;

  return {
    filterSection,
    filterView,
    query,
    filterServicio,
    filterTecnico,
    filterUnidad,
    filterTicket,
    filterYear,
    filterDesde,
    filterHasta,
    pageNum,
    pageSizeNum,
  };
}
