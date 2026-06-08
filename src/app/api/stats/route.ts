import { NextResponse } from 'next/server';
import { prisma } from '@/lib/prisma';

export async function GET() {
  try {
    const [maintenanceCount, installationCount, lastImport, totalPlacas] =
      await Promise.all([
        prisma.maintenance.count(),
        prisma.installation.count(),
        prisma.maintenance.findFirst({
          orderBy: { fecha: 'desc' },
          select: { fecha: true },
        }),
        prisma.maintenance.findMany({ distinct: ['placa'], select: { placa: true } }).then(r => r.length),
      ]);

    return NextResponse.json({
      maintenanceCount,
      installationCount,
      lastImport: lastImport?.fecha ?? null,
      totalPlacas,
    });
  } catch (error) {
    console.error('Error fetching stats:', error);
    return NextResponse.json(
      { error: 'Failed to fetch stats' },
      { status: 500 },
    );
  }
}
