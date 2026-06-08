import { ValidacionPage } from '@/features/validation';

export const dynamic = 'force-dynamic';

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{
    section?: string;
    view?: string;
    q?: string;
    servicio?: string;
    tecnico?: string;
    unidad?: string;
    ticket?: string;
    year?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  return <ValidacionPage searchParams={searchParams} />;
}
