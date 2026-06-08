import { CarriersPage } from '@/features/carriers/components/carriers-page';

export const dynamic = 'force-dynamic';

export default function Page({
  searchParams,
}: {
  searchParams: Promise<{ q?: string; cliente?: string; region?: string; ot?: string; provider?: string; page?: string }>;
}) {
  return <CarriersPage searchParams={searchParams} />;
}
