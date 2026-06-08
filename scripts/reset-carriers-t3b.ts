import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

function requireDryRun(): void {
  if (!process.argv.includes('--dry-run')) {
    throw new Error('Reset real deshabilitado en esta fase. Usa --dry-run.');
  }
}

async function main() {
  requireDryRun();

  const [unitsToDelete, credentialsToDelete, examples] = await Promise.all([
    prisma.carrierUnit.count({ where: { cliente: 'T3B' } }),
    prisma.carrierCredential.count({ where: { unit: { cliente: 'T3B' } } }),
    prisma.carrierUnit.findMany({
      where: { cliente: 'T3B' },
      orderBy: [{ idUnidad: 'asc' }, { id: 'asc' }],
      take: 20,
      select: {
        id: true,
        idUnidad: true,
        cliente: true,
        region: true,
        ot: true,
        placa: true,
        _count: { select: { credentials: true } },
      },
    }),
  ]);

  console.log('=== RESET CARRIERS T3B DRY-RUN ===');
  console.log('- Scope restricted to CarrierCredential and CarrierUnit only');
  console.log(`- CarrierCredential rows that would be deleted: ${credentialsToDelete}`);
  console.log(`- CarrierUnit rows that would be deleted: ${unitsToDelete}`);
  console.log(`- Example units affected: ${examples.length}`);

  for (const unit of examples) {
    console.log(
      `  - #${unit.id} ${unit.idUnidad} | cliente=${unit.cliente ?? '(null)'} | region=${unit.region ?? '(null)'} | ot=${unit.ot ?? '(null)'} | placa=${unit.placa ?? '(null)'} | credentials=${unit._count.credentials}`,
    );
  }
}

main()
  .catch((error) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
