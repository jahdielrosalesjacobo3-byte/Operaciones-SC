import { PrismaClient } from '@prisma/client';
import {
  CANONICAL_T3B_JSON_FILE,
  PROVIDERS,
  PROVIDER_IDENTIFIER_TYPE,
  ParsedCarrierRecord,
  buildDuplicateGroups,
  extractPlaca,
  fileExists,
  formatDuplicateGroups,
  getProviderValue,
  isSpecialValue,
  isValidCarrierRecord,
  parseCarrierSource,
} from './carriers-shared';

const prisma = new PrismaClient();

function parseArgs() {
  const args = process.argv.slice(2);
  return {
    dryRun: args.includes('--dry-run'),
    confirm: args.includes('--confirm'),
  };
}

function credKey(unitId: number, provider: string) {
  return `${unitId}:${provider}`;
}

interface Analysis {
  unitsToCreate: number;
  unitsToUpdate: number;
  unitsUnchanged: number;
  credentialsToCreate: number;
  credentialsToUpdate: number;
  credentialsUnchanged: number;
  specialWarnings: string[];
  duplicates: ReturnType<typeof buildAllDuplicates>;
}

function buildAllDuplicates(t3b: ParsedCarrierRecord[]) {
  return {
    idUnidad: buildDuplicateGroups(t3b, (r) => r.idUnidad),
    placa: buildDuplicateGroups(t3b, (r) => extractPlaca(r.idUnidad)),
    altan: buildDuplicateGroups(t3b, (r) => getProviderValue(r, 'altan')),
    globalstar: buildDuplicateGroups(t3b, (r) => getProviderValue(r, 'globalstar'), {
      ignoreSpecial: true,
    }),
    multicarrier: buildDuplicateGroups(t3b, (r) => getProviderValue(r, 'multicarrier')),
    orion: buildDuplicateGroups(t3b, (r) => getProviderValue(r, 'orion')),
  };
}

async function analyze(t3b: ParsedCarrierRecord[]): Promise<Analysis> {
  const dbUnits = await prisma.carrierUnit.findMany({
    select: {
      id: true,
      idUnidad: true,
      cliente: true,
      region: true,
      ot: true,
      placa: true,
      credentials: {
        select: { provider: true, identifierType: true, identifierValue: true },
      },
    },
  });

  const dbByIdUnidad = new Map(dbUnits.map((u) => [u.idUnidad, u]));

  let unitsToCreate = 0;
  let unitsToUpdate = 0;
  let unitsUnchanged = 0;
  let credentialsToCreate = 0;
  let credentialsToUpdate = 0;
  let credentialsUnchanged = 0;
  const specialWarnings: string[] = [];

  for (const record of t3b) {
    const existingUnit = dbByIdUnidad.get(record.idUnidad);
    const nextPlaca = extractPlaca(record.idUnidad);

    if (!existingUnit) {
      unitsToCreate++;
    } else {
      const needsUpdate =
        existingUnit.cliente !== record.cliente ||
        existingUnit.region !== record.region ||
        existingUnit.ot !== record.ot ||
        existingUnit.placa !== nextPlaca;
      if (needsUpdate) unitsToUpdate++;
      else unitsUnchanged++;
    }

    const credentialMap = new Map(
      (existingUnit?.credentials ?? []).map((c) => [c.provider, c]),
    );

    for (const provider of PROVIDERS) {
      const nextValue = getProviderValue(record, provider);
      if (nextValue == null) continue;

      if (isSpecialValue(nextValue)) {
        specialWarnings.push(`${record.idUnidad} | ${provider}=${nextValue}`);
      }

      const nextIdentifierType = PROVIDER_IDENTIFIER_TYPE[provider];
      const existingCredential = credentialMap.get(provider);
      if (!existingCredential) {
        credentialsToCreate++;
      } else if (
        existingCredential.identifierType !== nextIdentifierType ||
        existingCredential.identifierValue !== nextValue
      ) {
        credentialsToUpdate++;
      } else {
        credentialsUnchanged++;
      }
    }
  }

  return {
    unitsToCreate,
    unitsToUpdate,
    unitsUnchanged,
    credentialsToCreate,
    credentialsToUpdate,
    credentialsUnchanged,
    specialWarnings,
    duplicates: buildAllDuplicates(t3b),
  };
}

async function executeImport(t3b: ParsedCarrierRecord[]) {
  const existingUnits = await prisma.carrierUnit.findMany({
    select: { id: true, idUnidad: true, cliente: true, region: true, ot: true, placa: true },
  });
  const unitByIdUnidad = new Map(existingUnits.map((u) => [u.idUnidad, u]));

  const existingCreds = await prisma.carrierCredential.findMany({
    select: { unitId: true, provider: true, identifierType: true, identifierValue: true },
  });
  const credMap = new Map(
    existingCreds.map((c) => [credKey(c.unitId, c.provider), c]),
  );

  let unitsCreated = 0;
  let unitsUpdated = 0;
  let unitsUnchanged = 0;
  let credsCreated = 0;
  let credsUpdated = 0;
  let credsUnchanged = 0;

  await prisma.$transaction(
    async (tx) => {
      for (const record of t3b) {
        const placa = extractPlaca(record.idUnidad);
        const existingUnit = unitByIdUnidad.get(record.idUnidad);

        let unitId: number;

        if (!existingUnit) {
          const unit = await tx.carrierUnit.create({
            data: {
              idUnidad: record.idUnidad,
              cliente: record.cliente,
              region: record.region,
              ot: record.ot,
              placa,
            },
            select: { id: true },
          });
          unitId = unit.id;
          unitsCreated++;
        } else {
          const needsUpdate =
            existingUnit.cliente !== record.cliente ||
            existingUnit.region !== record.region ||
            existingUnit.ot !== record.ot ||
            existingUnit.placa !== placa;

          if (needsUpdate) {
            await tx.carrierUnit.update({
              where: { id: existingUnit.id },
              data: {
                cliente: record.cliente,
                region: record.region,
                ot: record.ot,
                placa,
              },
            });
            unitsUpdated++;
          } else {
            unitsUnchanged++;
          }
          unitId = existingUnit.id;
        }

        for (const provider of PROVIDERS) {
          const value = getProviderValue(record, provider);
          if (value == null) continue;
          const identifierType = PROVIDER_IDENTIFIER_TYPE[provider];
          const ck = credKey(unitId, provider);
          const existingCred = credMap.get(ck);

          if (!existingCred) {
            await tx.carrierCredential.create({
              data: { unitId, provider, identifierType, identifierValue: value },
            });
            credsCreated++;
          } else if (
            existingCred.identifierType !== identifierType ||
            existingCred.identifierValue !== value
          ) {
            await tx.carrierCredential.update({
              where: { unitId_provider: { unitId, provider } },
              data: { identifierType, identifierValue: value },
            });
            credsUpdated++;
          } else {
            credsUnchanged++;
          }
        }
      }
    },
    { timeout: 60000 },
  );

  return { unitsCreated, unitsUpdated, unitsUnchanged, credsCreated, credsUpdated, credsUnchanged };
}

function printAnalysis(
  parsed: ParsedCarrierRecord[],
  t3b: ParsedCarrierRecord[],
  nonT3b: ParsedCarrierRecord[],
  invalid: number,
  analysis: Analysis,
  mode: 'dry-run' | 'pre-confirm',
) {
  const label = mode === 'dry-run' ? 'DRY-RUN' : 'PRE-ANÁLISIS';
  console.log(`=== IMPORT CARRIERS T3B ${label} ===`);
  console.log('- Scope: CarrierCredential y CarrierUnit only');
  console.log(`- canonical file: ${CANONICAL_T3B_JSON_FILE}`);
  console.log(`- source records: ${parsed.length}`);
  console.log(`- invalid records skipped: ${invalid}`);
  console.log(`- T3B records considered: ${t3b.length}`);
  console.log(`- non-T3B records omitted: ${nonT3b.length}`);
  console.log(`- CarrierUnit to create:    ${analysis.unitsToCreate}`);
  console.log(`- CarrierUnit to update:    ${analysis.unitsToUpdate}`);
  console.log(`- CarrierUnit unchanged:    ${analysis.unitsUnchanged}`);
  console.log(`- CarrierCredential to create:    ${analysis.credentialsToCreate}`);
  console.log(`- CarrierCredential to update:    ${analysis.credentialsToUpdate}`);
  console.log(`- CarrierCredential unchanged:    ${analysis.credentialsUnchanged}`);

  const { duplicates } = analysis;
  console.log('\nWarnings: duplicate groups in canonical T3B JSON');
  console.log(`- id_unidad: ${duplicates.idUnidad.length}`);
  for (const line of formatDuplicateGroups(duplicates.idUnidad)) console.log(`  - ${line}`);
  console.log(`- placa: ${duplicates.placa.length}`);
  for (const line of formatDuplicateGroups(duplicates.placa)) console.log(`  - ${line}`);
  console.log(`- altan.msisdn: ${duplicates.altan.length}`);
  for (const line of formatDuplicateGroups(duplicates.altan)) console.log(`  - ${line}`);
  console.log(`- globalstar.esn (special ignored): ${duplicates.globalstar.length}`);
  for (const line of formatDuplicateGroups(duplicates.globalstar)) console.log(`  - ${line}`);
  console.log(`- multicarrier.id: ${duplicates.multicarrier.length}`);
  for (const line of formatDuplicateGroups(duplicates.multicarrier)) console.log(`  - ${line}`);
  console.log(`- orion.iccid: ${duplicates.orion.length}`);
  for (const line of formatDuplicateGroups(duplicates.orion)) console.log(`  - ${line}`);

  console.log('\nWarnings: special credential values');
  console.log(`- total special values detected: ${analysis.specialWarnings.length}`);
  for (const line of analysis.specialWarnings.slice(0, 20)) console.log(`  - ${line}`);
}

async function main() {
  const { dryRun, confirm } = parseArgs();

  if (!dryRun && !confirm) {
    throw new Error(
      'Especifica --dry-run para preview o --confirm para ejecutar.\n' +
        'Preview: npm run carriers:import:dry\n' +
        'Ejecutar: npm run carriers:import:t3b -- --confirm',
    );
  }

  if (!fileExists(CANONICAL_T3B_JSON_FILE)) {
    throw new Error(`Canonical T3B JSON not found: ${CANONICAL_T3B_JSON_FILE}`);
  }

  const parsed = parseCarrierSource(CANONICAL_T3B_JSON_FILE);
  const valid = parsed.filter(isValidCarrierRecord);
  const t3b = valid.filter((r) => r.cliente === 'T3B');
  const nonT3b = valid.filter((r) => r.cliente !== 'T3B');
  const invalid = parsed.length - valid.length;

  if (parsed.length === 0) {
    throw new Error('El archivo JSON no contiene registros. Abortando.');
  }

  if (confirm && nonT3b.length > 0) {
    throw new Error(
      `Validación estricta: el JSON contiene ${nonT3b.length} registro(s) no-T3B.\n` +
        'Usa el archivo canonical correcto (data/carriers/t3b-carriers-master.json).',
    );
  }

  const analysis = await analyze(t3b);
  printAnalysis(parsed, t3b, nonT3b, invalid, analysis, dryRun ? 'dry-run' : 'pre-confirm');

  if (dryRun) {
    console.log('\n- Sin cambios (dry-run)');
    return;
  }

  console.log('\n- Ejecutando import en transaction (timeout 60s)...');

  const result = await executeImport(t3b);

  console.log('\n=== IMPORT CARRIERS T3B RESULTADO ===');
  console.log(`- CarrierUnit creados:    ${result.unitsCreated}`);
  console.log(`- CarrierUnit actualizados: ${result.unitsUpdated}`);
  console.log(`- CarrierUnit sin cambio:   ${result.unitsUnchanged}`);
  console.log(`- CarrierCredential creados:    ${result.credsCreated}`);
  console.log(`- CarrierCredential actualizados: ${result.credsUpdated}`);
  console.log(`- CarrierCredential sin cambio:   ${result.credsUnchanged}`);

  const [finalUnits, finalCreds] = await Promise.all([
    prisma.carrierUnit.count(),
    prisma.carrierCredential.count(),
  ]);
  console.log(`\n- Estado final DB: CarrierUnit=${finalUnits}, CarrierCredential=${finalCreds}`);
}

main()
  .catch((err) => {
    console.error(err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
