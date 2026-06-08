import { MantenimientosPage } from '@/features/mantenimientos/components/mantenimientos-page';

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    year?: string;
    tipo?: string;
    cedis?: string;
    placa?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  return <MantenimientosPage searchParams={searchParams} />;
}
