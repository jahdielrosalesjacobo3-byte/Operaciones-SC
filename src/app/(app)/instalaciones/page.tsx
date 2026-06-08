import { InstallationsPage } from '@/features/installations/components/installations-page';

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{
    q?: string;
    year?: string;
    subtipo?: string;
    cedis?: string;
    page?: string;
    pageSize?: string;
  }>;
}) {
  return <InstallationsPage searchParams={searchParams} />;
}
