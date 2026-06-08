import { NextResponse } from 'next/server';
import { getMaintenanceCount } from '@/server/maintenance/queries';
import { getInstallationCount } from '@/server/installations/queries';

export async function GET() {
  try {
    const [maintenanceCount, installationCount] = await Promise.all([
      getMaintenanceCount(),
      getInstallationCount(),
    ]);

    return NextResponse.json({
      status: 'ok',
      database: 'sqlite',
      maintenanceCount,
      installationCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'Unknown error';
    return NextResponse.json(
      { status: 'error', database: 'sqlite', message },
      { status: 500 },
    );
  }
}
