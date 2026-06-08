import { z } from 'zod';
import { VALID_PAGE_SIZES, type ValidPageSize } from '@/server/carriers/queries';

export type CarrierStatusFilter = 'complete' | 'pending' | 'incomplete';
const VALID_STATUSES: CarrierStatusFilter[] = ['complete', 'pending', 'incomplete'];

const schema = z.object({
  q: z.string().optional(),
  cliente: z.string().optional(),
  region: z.string().optional(),
  ot: z.string().optional(),
  provider: z.string().optional(),
  cedisName: z.string().optional(),
  placa: z.string().optional(),
  activation: z.string().optional(),
  status: z.string().optional(),
  page: z.string().optional(),
  pageSize: z.string().optional(),
});

export function parseCarriersSearchParams(input: z.input<typeof schema>) {
  const sp = schema.parse(input);

  const query = sp.q?.trim() || undefined;
  const filterCliente = sp.cliente?.trim() || undefined;
  const filterRegion = sp.region?.trim() || undefined;
  const filterOt = sp.ot?.trim() || undefined;
  const filterProvider = sp.provider?.trim().toLowerCase() || undefined;
  const filterCedis = sp.cedisName?.trim() || undefined;
  const filterPlaca = sp.placa?.trim() || undefined;
  const filterActivation = sp.activation === 'pending' ? 'pending' as const : undefined;

  const rawStatus = sp.status?.trim();
  const filterStatus: CarrierStatusFilter | undefined = (VALID_STATUSES as string[]).includes(rawStatus ?? '')
    ? (rawStatus as CarrierStatusFilter)
    : undefined;

  const pageNum = Math.max(1, parseInt(sp.page ?? '1', 10) || 1);

  const rawPageSize = parseInt(sp.pageSize ?? '20', 10);
  const pageSizeNum: ValidPageSize = (VALID_PAGE_SIZES as readonly number[]).includes(rawPageSize)
    ? (rawPageSize as ValidPageSize)
    : 20;

  return { query, filterCliente, filterRegion, filterOt, filterProvider, filterCedis, filterPlaca, filterActivation, filterStatus, pageNum, pageSizeNum };
}
