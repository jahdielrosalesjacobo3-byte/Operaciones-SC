import { getTechnicianDashboard } from '@/server/technicians/queries';
import { TecnicosPage } from '@/features/tecnicos/components/tecnicos-page';
import { parseTecnicosSearchParams } from '@/features/tecnicos/utils/search-params';

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const { q, page, pageSize } = parseTecnicosSearchParams(await searchParams);
  const result = await getTechnicianDashboard({ q, page, pageSize });
  return <TecnicosPage result={result} q={q} />;
}
