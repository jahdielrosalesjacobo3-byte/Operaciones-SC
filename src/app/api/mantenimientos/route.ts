import { NextResponse } from 'next/server';
import type { NextRequest } from 'next/server';
import { getMaintenances } from '@/server/maintenance/queries';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = request.nextUrl;

    const rawPage = parseInt(searchParams.get('page') ?? '1', 10);
    const rawPageSize = parseInt(searchParams.get('pageSize') ?? '20', 10);
    const q = searchParams.get('q') ?? undefined;

    const result = await getMaintenances({
      page: isNaN(rawPage) ? 1 : rawPage,
      pageSize: isNaN(rawPageSize) ? 20 : rawPageSize,
      q,
    });

    return NextResponse.json(result);
  } catch (error) {
    console.error('Error fetching maintenances:', error);
    return NextResponse.json(
      { error: 'Error fetching maintenances' },
      { status: 500 },
    );
  }
}
