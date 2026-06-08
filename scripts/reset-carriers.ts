import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import { PRISMA_BACKUPS_DIR, fileExists } from './carriers-shared';

const prisma = new PrismaClient();

function parseArgs() {
  const args = process.argv.slice(2);
  const scopeIdx = args.indexOf('--scope');
  return {
    dryRun: args.includes('--dry-run'),
    confirm: args.includes('--confirm'),
    scope: scopeIdx !== -1 ? args[scopeIdx + 1] : undefined,
  };
}

function findLatestBackup(): string | null {
  if (!fileExists(PRISMA_BACKUPS_DIR)) return null;
  const files = fs
    .readdirSync(PRISMA_BACKUPS_DIR)
    .filter((f) => f.endsWith('.db'))
    .sort()
    .reverse();
  return files[0] ?? null;
}

async function main() {
  const { dryRun, confirm, scope } = parseArgs();

  if (!dryRun && !confirm) {
    throw new Error(
      'Modo real requiere --confirm y --scope all-carriers.\n' +
        'Preview: npm run carriers:reset:dry\n' +
        'Ejecutar: npm run carriers:reset -- --confirm --scope all-carriers',
    );
  }

  if (!dryRun && scope !== 'all-carriers') {
    throw new Error(
      'Reset real requiere --scope all-carriers para confirmar el alcance completo.',
    );
  }

  const [unitsBefore, credsBefore, t3bCount, nonT3bCount] = await Promise.all([
    prisma.carrierUnit.count(),
    prisma.carrierCredential.count(),
    prisma.carrierUnit.count({ where: { cliente: 'T3B' } }),
    prisma.carrierUnit.count({ where: { cliente: { not: 'T3B' } } }),
  ]);

  if (dryRun) {
    console.log('=== RESET CARRIERS DRY-RUN ===');
    console.log('- Scope: ALL CarrierUnit + ALL CarrierCredential (no solo T3B)');
    console.log(`- CarrierCredential rows que SERÍAN borradas: ${credsBefore}`);
    console.log(`- CarrierUnit rows que SERÍAN borradas:       ${unitsBefore}`);
    console.log(`  - T3B:     ${t3bCount}`);
    console.log(`  - non-T3B: ${nonT3bCount}`);
    console.log('- Sin cambios (dry-run)');
    return;
  }

  const latestBackup = findLatestBackup();
  if (!latestBackup) {
    throw new Error(
      'No se encontró ningún backup en prisma/backups/.\n' +
        'Corre npm run carriers:backup primero.',
    );
  }

  console.log('=== RESET CARRIERS ===');
  console.log(`- Backup encontrado: ${latestBackup}`);
  console.log(`- Before: CarrierUnit=${unitsBefore}, CarrierCredential=${credsBefore}`);
  console.log('- Ejecutando reset en transaction...');

  await prisma.$transaction(async (tx) => {
    await tx.carrierCredential.deleteMany();
    await tx.carrierUnit.deleteMany();
  });

  const [unitsAfter, credsAfter] = await Promise.all([
    prisma.carrierUnit.count(),
    prisma.carrierCredential.count(),
  ]);

  console.log(`- After:   CarrierUnit=${unitsAfter}, CarrierCredential=${credsAfter}`);
  console.log(
    `- Deleted: CarrierUnit=${unitsBefore - unitsAfter}, CarrierCredential=${credsBefore - credsAfter}`,
  );
  console.log('- Reset completo.');
  console.log('- Siguiente paso: npm run carriers:import:t3b -- --confirm');
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
