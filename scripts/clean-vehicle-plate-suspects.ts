/**
 * clean-vehicle-plate-suspects.ts
 *
 * Applies approved plate sanitation decisions from the manual audit.
 * Safe by default: requires --apply --yes to write anything to DB.
 *
 * Usage:
 *   --dry-run   Show what would happen, no DB writes
 *   --apply     Requires --yes to execute; aborts otherwise
 *   --yes       Confirms execution when paired with --apply
 */

import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// ─── Arg parsing ─────────────────────────────────────────────────────────────

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    apply: args.includes('--apply'),
    yes: args.includes('--yes'),
  };
}

// ─── Approved decisions (hardcoded from manual audit) ────────────────────────

const CARRIER_UPDATES = [
  { id: 2961, expectedCurrent: 'BMW',    newPlaca: 'K26BLA'  },
  { id: 2963, expectedCurrent: 'BMWX5',  newPlaca: 'PWC524E' },
  { id: 2964, expectedCurrent: 'DURANGO', newPlaca: '594WEA'  },
  { id: 2965, expectedCurrent: 'GWM',    newPlaca: '67G763'  },
];

const MAINTENANCE_DELETE_IDS = [132, 188]; // placa=VARIOS
const INSTALLATION_DELETE_IDS = [245, 248, 250, 252, 254]; // placa=VARIOS

const SPLIT_MAINTENANCE_ID = 102; // LH02101/LE82666 → two records

// Not touching these:
const IGNORED_MAINTENANCE_ID = 45;   // placa=149058, decision: ignore
const PENDING_CARRIER_ID = 2962;     // placa=BMWX5, pending duplicate review

// ─── Backup ───────────────────────────────────────────────────────────────────

const BACKUPS_DIR = path.join(process.cwd(), 'backups');

async function createBackup(): Promise<string> {
  if (!fs.existsSync(BACKUPS_DIR)) {
    fs.mkdirSync(BACKUPS_DIR, { recursive: true });
  }

  const now = new Date();
  const ts = now.toISOString().replace(/[-:T]/g, '').slice(0, 15);
  const filePath = path.join(BACKUPS_DIR, `vehicle-plate-suspects-backup-${ts}.json`);

  const [carrierToModify, carrierPending, maintenanceToDelete, maintenanceSplit,
    maintenanceIgnored, installationToDelete] = await Promise.all([
    prisma.carrierUnit.findMany({
      where: { id: { in: CARRIER_UPDATES.map(u => u.id) } },
    }),
    prisma.carrierUnit.findUnique({ where: { id: PENDING_CARRIER_ID } }),
    prisma.maintenance.findMany({
      where: { id: { in: MAINTENANCE_DELETE_IDS } },
    }),
    prisma.maintenance.findUnique({ where: { id: SPLIT_MAINTENANCE_ID } }),
    prisma.maintenance.findUnique({ where: { id: IGNORED_MAINTENANCE_ID } }),
    prisma.installation.findMany({
      where: { id: { in: INSTALLATION_DELETE_IDS } },
    }),
  ]);

  const backup = {
    generatedAt: now.toISOString(),
    note: 'Backup before clean-vehicle-plate-suspects --apply --yes',
    carrierUnit: {
      toModify: carrierToModify,
      pending_DO_NOT_MODIFY: carrierPending,
    },
    maintenance: {
      toDelete: maintenanceToDelete,
      toSplit: maintenanceSplit,
      ignored_DO_NOT_MODIFY: maintenanceIgnored,
    },
    installation: {
      toDelete: installationToDelete,
    },
  };

  fs.writeFileSync(filePath, JSON.stringify(backup, null, 2), 'utf-8');
  return filePath;
}

// ─── Pre-flight checks ────────────────────────────────────────────────────────

async function preflight(): Promise<{ ok: boolean; errors: string[] }> {
  const errors: string[] = [];

  // Verify CarrierUnit current values
  for (const u of CARRIER_UPDATES) {
    const row = await prisma.carrierUnit.findUnique({ where: { id: u.id }, select: { id: true, placa: true } });
    if (!row) {
      errors.push(`CarrierUnit id=${u.id} not found`);
    } else if (row.placa !== u.expectedCurrent) {
      errors.push(`CarrierUnit id=${u.id}: expected placa='${u.expectedCurrent}', found '${row.placa}' — aborting`);
    }
  }

  // Verify Maintenance VARIOS records
  for (const id of MAINTENANCE_DELETE_IDS) {
    const row = await prisma.maintenance.findUnique({ where: { id }, select: { id: true, placa: true } });
    if (!row) {
      errors.push(`Maintenance id=${id} not found`);
    } else if (row.placa !== 'VARIOS') {
      errors.push(`Maintenance id=${id}: expected placa='VARIOS', found '${row.placa}' — aborting`);
    }
  }

  // Verify Installation VARIOS records
  for (const id of INSTALLATION_DELETE_IDS) {
    const row = await prisma.installation.findUnique({ where: { id }, select: { id: true, placa: true } });
    if (!row) {
      errors.push(`Installation id=${id} not found`);
    } else if (row.placa !== 'VARIOS') {
      errors.push(`Installation id=${id}: expected placa='VARIOS', found '${row.placa}' — aborting`);
    }
  }

  // Verify Maintenance split record
  const splitRow = await prisma.maintenance.findUnique({
    where: { id: SPLIT_MAINTENANCE_ID },
    select: { id: true, placa: true },
  });
  if (!splitRow) {
    errors.push(`Maintenance id=${SPLIT_MAINTENANCE_ID} (split) not found`);
  } else if (splitRow.placa !== 'LH02101/LE82666') {
    errors.push(`Maintenance id=${SPLIT_MAINTENANCE_ID}: expected placa='LH02101/LE82666', found '${splitRow.placa}' — aborting`);
  }

  return { ok: errors.length === 0, errors };
}

// ─── Dry-run report ───────────────────────────────────────────────────────────

async function printDryRun() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  clean-vehicle-plate-suspects — DRY RUN');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  console.log('── A. CarrierUnit updates (4) ──────────────────');
  for (const u of CARRIER_UPDATES) {
    const row = await prisma.carrierUnit.findUnique({
      where: { id: u.id },
      select: { id: true, placa: true, idUnidad: true, ot: true, region: true },
    });
    const current = row?.placa ?? '(not found)';
    const match = current === u.expectedCurrent ? '✓' : '✗ MISMATCH';
    console.log(`  CarrierUnit id=${u.id}  ${match}`);
    console.log(`    current : ${current}`);
    console.log(`    → new   : ${u.newPlaca}`);
    if (row) console.log(`    context : idUnidad=${row.idUnidad}, ot=${row.ot}, region=${row.region}`);
  }

  console.log('\n── B. Maintenance deletes (VARIOS) ─────────────');
  for (const id of MAINTENANCE_DELETE_IDS) {
    const row = await prisma.maintenance.findUnique({ where: { id } });
    if (row) {
      console.log(`  DELETE Maintenance id=${id}`);
      console.log(`    placa=${row.placa}, numOdt=${row.numOdt}, cedis=${row.cedis}, fecha=${row.fecha.toISOString().slice(0, 10)}`);
    } else {
      console.log(`  Maintenance id=${id} — NOT FOUND`);
    }
  }

  console.log('\n── C. Installation deletes (VARIOS) ────────────');
  for (const id of INSTALLATION_DELETE_IDS) {
    const row = await prisma.installation.findUnique({ where: { id } });
    if (row) {
      console.log(`  DELETE Installation id=${id}`);
      console.log(`    placa=${row.placa}, numOdt=${row.numOdt}, cedis=${row.cedis}, fecha=${row.fecha.toISOString().slice(0, 10)}`);
    } else {
      console.log(`  Installation id=${id} — NOT FOUND`);
    }
  }

  console.log('\n── D. Maintenance split ────────────────────────');
  const splitRow = await prisma.maintenance.findUnique({ where: { id: SPLIT_MAINTENANCE_ID } });
  if (splitRow) {
    console.log(`  UPDATE Maintenance id=${SPLIT_MAINTENANCE_ID}`);
    console.log(`    current placa : ${splitRow.placa}`);
    console.log(`    → new placa   : LH02101`);
    console.log(`  INSERT new Maintenance`);
    console.log(`    placa         : LE82666`);
    console.log(`    numOdt        : ${splitRow.numOdt}`);
    console.log(`    cedis         : ${splitRow.cedis}`);
    console.log(`    fecha         : ${splitRow.fecha.toISOString().slice(0, 10)}`);
    console.log(`    actividad     : ${splitRow.actividad}`);
    console.log(`    Note: createdAt/updatedAt set to now() for new record`);
  } else {
    console.log(`  Maintenance id=${SPLIT_MAINTENANCE_ID} — NOT FOUND`);
  }

  console.log('\n── E. Not touching (as decided) ────────────────');
  console.log(`  IGNORED  : Maintenance id=${IGNORED_MAINTENANCE_ID} (placa=149058) — stays as-is`);
  console.log(`  PENDING  : CarrierUnit id=${PENDING_CARRIER_ID} (placa=BMWX5) — duplicate review pending`);

  console.log('\n── Pre-flight check ────────────────────────────');
  const { ok, errors } = await preflight();
  if (ok) {
    console.log('  ✓ All pre-flight checks passed — safe to apply');
  } else {
    console.log('  ✗ Pre-flight issues found:');
    errors.forEach(e => console.log(`    - ${e}`));
  }

  console.log('\n[DRY RUN] No changes written to DB.');
  console.log('  To apply: npx ts-node --compiler-options \'{"module":"CommonJS"}\' scripts/clean-vehicle-plate-suspects.ts --apply --yes');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ─── Apply ────────────────────────────────────────────────────────────────────

async function applyChanges() {
  console.log('\n━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  clean-vehicle-plate-suspects — APPLY');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');

  // Pre-flight
  console.log('[1/4] Pre-flight checks...');
  const { ok, errors } = await preflight();
  if (!ok) {
    console.log('\n  ✗ ABORTADO — pre-flight fallido:');
    errors.forEach(e => console.log(`    - ${e}`));
    process.exit(1);
  }
  console.log('  ✓ Pre-flight OK\n');

  // Backup
  console.log('[2/4] Creando backup...');
  const backupPath = await createBackup();
  console.log(`  ✓ Backup escrito en: ${backupPath}\n`);

  // Transaction
  console.log('[3/4] Ejecutando transacción...');

  const splitSource = await prisma.maintenance.findUniqueOrThrow({
    where: { id: SPLIT_MAINTENANCE_ID },
  });

  await prisma.$transaction(async (tx) => {
    // A. CarrierUnit updates
    for (const u of CARRIER_UPDATES) {
      await tx.carrierUnit.update({
        where: { id: u.id },
        data: { placa: u.newPlaca },
      });
      console.log(`  ✓ CarrierUnit id=${u.id}: ${u.expectedCurrent} → ${u.newPlaca}`);
    }

    // B. Maintenance deletes (VARIOS)
    for (const id of MAINTENANCE_DELETE_IDS) {
      await tx.maintenance.delete({ where: { id } });
      console.log(`  ✓ Deleted Maintenance id=${id} (VARIOS)`);
    }

    // C. Installation deletes (VARIOS)
    for (const id of INSTALLATION_DELETE_IDS) {
      await tx.installation.delete({ where: { id } });
      console.log(`  ✓ Deleted Installation id=${id} (VARIOS)`);
    }

    // D. Split Maintenance id=102
    await tx.maintenance.update({
      where: { id: SPLIT_MAINTENANCE_ID },
      data: { placa: 'LH02101' },
    });
    console.log(`  ✓ Updated Maintenance id=${SPLIT_MAINTENANCE_ID}: LH02101/LE82666 → LH02101`);

    await tx.maintenance.create({
      data: {
        numOdt: splitSource.numOdt ? `${splitSource.numOdt}-LE` : null,
        fecha: splitSource.fecha,
        anio: splitSource.anio,
        mes: splitSource.mes,
        mesNombre: splitSource.mesNombre,
        actividad: splitSource.actividad,
        cedis: splitSource.cedis,
        placa: 'LE82666',
      },
    });
    console.log(`  ✓ Inserted new Maintenance: placa=LE82666 (split from id=${SPLIT_MAINTENANCE_ID})`);
  });

  // Report
  console.log('\n[4/4] Reporte final...');

  const carrierCheck = await prisma.carrierUnit.findMany({
    where: { id: { in: CARRIER_UPDATES.map(u => u.id) } },
    select: { id: true, placa: true },
  });
  console.log('\n  CarrierUnit state post-apply:');
  carrierCheck.forEach(r => console.log(`    id=${r.id} placa=${r.placa}`));

  const mCheck = await prisma.maintenance.findMany({
    where: { placa: { in: ['LH02101', 'LE82666'] } },
    select: { id: true, placa: true, numOdt: true },
  });
  console.log('\n  Maintenance split result:');
  mCheck.forEach(r => console.log(`    id=${r.id} placa=${r.placa} numOdt=${r.numOdt}`));

  const variosM = await prisma.maintenance.count({ where: { placa: 'VARIOS' } });
  const variosI = await prisma.installation.count({ where: { placa: 'VARIOS' } });
  console.log(`\n  VARIOS restantes — Maintenance: ${variosM}, Installation: ${variosI}`);

  console.log('\n  Not touched (as decided):');
  console.log(`    Maintenance id=${IGNORED_MAINTENANCE_ID} (149058) — unchanged`);
  console.log(`    CarrierUnit id=${PENDING_CARRIER_ID} (BMWX5 duplicate) — unchanged`);

  console.log('\n  ✓ Saneamiento completado. Ahora puedes ejecutar:');
  console.log('    npm run db:seed-vehicles:audit   (verificar calidad post-saneo)');
  console.log('    npm run db:seed-vehicles          (seed real, requiere aprobación)');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

// ─── Main ─────────────────────────────────────────────────────────────────────

async function main() {
  const { dryRun, apply, yes } = parseArgs();

  if (!dryRun && !apply) {
    console.log('\nUso:');
    console.log('  --dry-run         Ver qué haría, sin escribir DB');
    console.log('  --apply           Requiere --yes para ejecutar');
    console.log('  --apply --yes     Aplica cambios con backup previo');
    process.exit(0);
  }

  if (apply && !yes) {
    console.log('\n  ✗ Para aplicar cambios usa: --apply --yes');
    console.log('    Primero ejecuta --dry-run para revisar.\n');
    process.exit(1);
  }

  if (dryRun) {
    await printDryRun();
    return;
  }

  if (apply && yes) {
    await applyChanges();
  }
}

main()
  .catch((e) => {
    console.error('\nError fatal:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
