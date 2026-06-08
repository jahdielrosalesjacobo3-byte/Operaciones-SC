import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

// ─── Arg parsing ─────────────────────────────────────────────────────────────

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    qualityReport: args.includes('--quality-report'),
    allowSuspects: args.includes('--allow-suspects'),
  };
}

// ─── Manual exclusion list ───────────────────────────────────────────────────
// Plates decided manually as "do not seed into Vehicle".
// Source records remain untouched in their origin tables.
//
// 149058 — suspect_numeric; Maintenance id=45 (Puebla, 2025-02-04, ODS 14809).
//           Likely an internal folio captured instead of a real plate.
//           Decision: IGNORE (2026-05-26).
const EXCLUDED_FROM_VEHICLE_SEED = new Set<string>([
  '149058',
]);

// ─── Plate quality classification ────────────────────────────────────────────

type PlateCategory =
  | 'valid_like'
  | 'suspect_model'
  | 'suspect_numeric'
  | 'suspect_short'
  | 'suspect_text'
  | 'suspect_other';

const KNOWN_MODELS = new Set([
  'BMW', 'BMWX5', 'DURANGO', 'GWM', 'RAM', 'TRAILER', 'CAMION', 'CAMIONETA',
  'PICKUP', 'VAN', 'SEDAN', 'TORTON', 'TRACTO', 'URVAN', 'HILUX', 'FRONTIER',
  'NP300', 'SPRINTER', 'INTERNACIONAL', 'INTERNATIONAL', 'FREIGHTLINER',
  'KENWORTH', 'VOLVO', 'ISUZU', 'NISSAN', 'TOYOTA', 'FORD', 'CHEVROLET',
]);

function classifyPlate(plate: string): PlateCategory {
  if (plate.length < 4) return 'suspect_short';
  if (KNOWN_MODELS.has(plate)) return 'suspect_model';
  if (/^\d+$/.test(plate)) return 'suspect_numeric';
  if (/^[A-Z]+$/.test(plate)) return 'suspect_text';
  if (/\s/.test(plate) || /[^A-Z0-9-]/.test(plate) || /-{2,}/.test(plate)) return 'suspect_other';
  if (/[A-Z]/.test(plate) && /[0-9]/.test(plate)) return 'valid_like';
  return 'suspect_other';
}

interface ClassifiedPlate {
  plate: string;
  category: PlateCategory;
}

function classifyAll(plates: string[]): ClassifiedPlate[] {
  return plates.map((plate) => ({ plate, category: classifyPlate(plate) }));
}

function groupByCategory(classified: ClassifiedPlate[]): Record<PlateCategory, string[]> {
  const groups: Record<PlateCategory, string[]> = {
    valid_like: [],
    suspect_model: [],
    suspect_numeric: [],
    suspect_short: [],
    suspect_text: [],
    suspect_other: [],
  };
  for (const { plate, category } of classified) {
    groups[category].push(plate);
  }
  return groups;
}

// ─── DB reads ────────────────────────────────────────────────────────────────

function isMinimallyValid(p: string): boolean {
  return p.length >= 3;
}

async function getKnownUnitPlatesLocal(): Promise<string[]> {
  const [mRows, iRows, cRows] = await Promise.all([
    prisma.maintenance.findMany({ distinct: ['placa'], select: { placa: true } }),
    prisma.installation.findMany({ distinct: ['placa'], select: { placa: true } }),
    prisma.carrierUnit.findMany({
      where: { placa: { not: null } },
      distinct: ['placa'],
      select: { placa: true },
    }),
  ]);

  const seen = new Set<string>();
  const add = (p: string | null | undefined) => {
    const v = p?.trim().toUpperCase();
    if (v && isMinimallyValid(v) && !EXCLUDED_FROM_VEHICLE_SEED.has(v)) seen.add(v);
  };

  mRows.forEach((r) => add(r.placa));
  iRows.forEach((r) => add(r.placa));
  cRows.forEach((r) => add(r.placa));

  return [...seen].sort();
}

// ─── Report generation ───────────────────────────────────────────────────────

const REPORTS_DIR = path.join(process.cwd(), 'reports');

function ensureReportsDir() {
  if (!fs.existsSync(REPORTS_DIR)) fs.mkdirSync(REPORTS_DIR, { recursive: true });
}

function sample(arr: string[], n: number): string {
  return arr.slice(0, n).join(', ') + (arr.length > n ? ` (+${arr.length - n} más)` : '');
}

function writeJsonReport(
  groups: Record<PlateCategory, string[]>,
  totalCandidates: number,
) {
  ensureReportsDir();
  const report = {
    generatedAt: new Date().toISOString(),
    totals: {
      candidates: totalCandidates,
      validLike: groups.valid_like.length,
      suspect: totalCandidates - groups.valid_like.length,
    },
    categories: groups,
  };
  fs.writeFileSync(
    path.join(REPORTS_DIR, 'vehicle-plate-quality-report.json'),
    JSON.stringify(report, null, 2),
    'utf-8',
  );
}

function writeMdReport(
  groups: Record<PlateCategory, string[]>,
  totalCandidates: number,
) {
  ensureReportsDir();
  const totalSuspect = totalCandidates - groups.valid_like.length;
  const lines: string[] = [
    '# Reporte de calidad de placas — Vehicle backfill',
    '',
    `**Generado:** ${new Date().toISOString()}`,
    '',
    '## Resumen',
    '',
    `| Categoría | Count |`,
    `|---|---|`,
    `| **valid_like** | ${groups.valid_like.length} |`,
    `| suspect_model | ${groups.suspect_model.length} |`,
    `| suspect_numeric | ${groups.suspect_numeric.length} |`,
    `| suspect_short | ${groups.suspect_short.length} |`,
    `| suspect_text | ${groups.suspect_text.length} |`,
    `| suspect_other | ${groups.suspect_other.length} |`,
    `| **Total candidatas** | **${totalCandidates}** |`,
    `| **Total sospechosas** | **${totalSuspect}** |`,
    '',
    '## Recomendación',
    '',
    totalSuspect > 0
      ? `Se detectaron **${totalSuspect} entradas sospechosas**. Revisar la lista completa antes de ejecutar \`npm run db:seed-vehicles\`. Usa \`--allow-suspects\` solo bajo aprobación explícita.`
      : 'No se detectaron entradas sospechosas. Puedes ejecutar `npm run db:seed-vehicles`.',
    '',
  ];

  const CATS: PlateCategory[] = [
    'suspect_model', 'suspect_numeric', 'suspect_short', 'suspect_text', 'suspect_other',
  ];

  for (const cat of CATS) {
    if (groups[cat].length === 0) continue;
    lines.push(`## ${cat} (${groups[cat].length})`);
    lines.push('');
    lines.push(groups[cat].join(', '));
    lines.push('');
  }

  lines.push('## valid_like (muestra)');
  lines.push('');
  lines.push(sample(groups.valid_like, 30));
  lines.push('');

  fs.writeFileSync(
    path.join(REPORTS_DIR, 'vehicle-plate-quality-report.md'),
    lines.join('\n'),
    'utf-8',
  );
}

// ─── Console quality report ──────────────────────────────────────────────────

function printQualityReport(groups: Record<PlateCategory, string[]>, totalCandidates: number) {
  const totalSuspect = totalCandidates - groups.valid_like.length;

  console.log('\n── Calidad de placas ───────────────────');
  console.log(`  valid_like        : ${groups.valid_like.length}`);
  console.log(`  suspect_model     : ${groups.suspect_model.length}`);
  console.log(`  suspect_numeric   : ${groups.suspect_numeric.length}`);
  console.log(`  suspect_short     : ${groups.suspect_short.length}`);
  console.log(`  suspect_text      : ${groups.suspect_text.length}`);
  console.log(`  suspect_other     : ${groups.suspect_other.length}`);
  console.log(`  ─────────────────────────────────────`);
  console.log(`  Total candidatas  : ${totalCandidates}`);
  console.log(`  Total sospechosas : ${totalSuspect}`);

  if (groups.suspect_model.length > 0)
    console.log(`\n  suspect_model     → ${sample(groups.suspect_model, 8)}`);
  if (groups.suspect_numeric.length > 0)
    console.log(`  suspect_numeric   → ${sample(groups.suspect_numeric, 8)}`);
  if (groups.suspect_short.length > 0)
    console.log(`  suspect_short     → ${sample(groups.suspect_short, 8)}`);
  if (groups.suspect_text.length > 0)
    console.log(`  suspect_text      → ${sample(groups.suspect_text, 8)}`);
  if (groups.suspect_other.length > 0)
    console.log(`  suspect_other     → ${sample(groups.suspect_other, 8)}`);

  if (totalSuspect > 0) {
    console.log('\n  ⚠ No se recomienda ejecutar modo real hasta revisar sospechosas.');
    console.log('    Consulta: reports/vehicle-plate-quality-report.md');
  }
}

// ─── Main ────────────────────────────────────────────────────────────────────

async function main() {
  const { dryRun, qualityReport, allowSuspects } = parseArgs();
  const auditMode = dryRun || qualityReport;

  console.log('');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');
  console.log('  seed-vehicles-from-placas');
  if (qualityReport) console.log('  MODO: QUALITY REPORT (sin escritura)');
  else if (dryRun) console.log('  MODO: DRY RUN (sin escritura)');
  else console.log('  MODO: REAL');
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━');

  // 1. Obtener placas canónicas
  const placas = await getKnownUnitPlatesLocal();
  console.log(`\n[1/3] Placas detectadas desde fuentes operativas: ${placas.length}`);
  if (EXCLUDED_FROM_VEHICLE_SEED.size > 0)
    console.log(`  Excluidas por decisión manual (${EXCLUDED_FROM_VEHICLE_SEED.size}): ${[...EXCLUDED_FROM_VEHICLE_SEED].join(', ')}`);

  // 2. Clasificar calidad
  const classified = classifyAll(placas);
  const groups = groupByCategory(classified);
  const totalSuspect = placas.length - groups.valid_like.length;

  // 3. Leer Vehicle existentes
  const existing = await prisma.vehicle.findMany({ select: { plate: true } });
  const existingPlates = new Set(
    existing.map((v) => v.plate?.trim().toUpperCase()).filter((p): p is string => Boolean(p)),
  );
  console.log(`[2/3] Vehículos ya en catálogo Vehicle: ${existingPlates.size}`);

  // 4. Delta
  const toCreate = placas.filter((p) => !existingPlates.has(p));
  const alreadyExist = placas.filter((p) => existingPlates.has(p));

  console.log('\n── Resumen ─────────────────────────────');
  console.log(`  Placas candidatas totales : ${placas.length}`);
  console.log(`  Ya en Vehicle             : ${alreadyExist.length}`);
  console.log(`  Nuevas por crear          : ${toCreate.length}`);

  if (alreadyExist.length > 0)
    console.log(`\n  Ejemplos ya existentes    : ${sample(alreadyExist, 5)}`);
  if (toCreate.length > 0)
    console.log(`  Ejemplos por crear        : ${sample(toCreate, 10)}`);

  // 5. Calidad siempre se imprime
  printQualityReport(groups, placas.length);

  // 6. Generar archivos de reporte
  writeJsonReport(groups, placas.length);
  writeMdReport(groups, placas.length);
  console.log('\n  Reportes escritos en reports/');

  // 7. Salida si modo auditoría
  if (auditMode) {
    const label = qualityReport ? '[QUALITY REPORT]' : '[DRY RUN]';
    console.log(`\n${label} Sin cambios en DB.`);
    if (!qualityReport) console.log('  Usa npm run db:seed-vehicles para ejecutar.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    return;
  }

  // 8. Guard: abortar si hay sospechosas y no se pasó --allow-suspects
  if (totalSuspect > 0 && !allowSuspects) {
    console.log('\n  ✗ ABORTADO: se detectaron entradas sospechosas.');
    console.log('    Revisa reports/vehicle-plate-quality-report.md');
    console.log('    y ejecuta con --allow-suspects bajo aprobación explícita.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    process.exit(1);
  }

  // 9. Upsert real
  if (toCreate.length === 0) {
    console.log('\n[3/3] Nada por crear. Vehicle ya está al día.');
    console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
    return;
  }

  if (allowSuspects && totalSuspect > 0)
    console.log(`\n  ⚠ --allow-suspects activo: se insertarán ${totalSuspect} entradas sospechosas.`);

  console.log(`\n[3/3] Creando ${toCreate.length} registros en Vehicle...`);

  let created = 0;
  let errors = 0;

  for (const plate of toCreate) {
    try {
      await prisma.vehicle.upsert({
        where: { plate },
        update: {},
        create: { plate, name: plate, active: true },
      });
      created++;
    } catch (err) {
      errors++;
      console.error(`  ✗ Error en ${plate}:`, err instanceof Error ? err.message : err);
    }
  }

  const totalFinal = await prisma.vehicle.count();
  console.log('\n── Resultado ───────────────────────────');
  console.log(`  Creados            : ${created}`);
  console.log(`  Errores            : ${errors}`);
  console.log(`  Total Vehicle final: ${totalFinal}`);
  if (created > 0)
    console.log(`  Ejemplos insertados: ${sample(toCreate, 5)}`);
  console.log('━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━\n');
}

main()
  .catch((e) => {
    console.error('Error fatal:', e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
