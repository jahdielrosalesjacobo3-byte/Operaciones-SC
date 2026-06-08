import { PrismaClient } from '@prisma/client';
import {
  PROVIDERS,
  SOURCE_JSON_FILE,
  buildDuplicateGroups,
  extractPlaca,
  formatDuplicateGroups,
  getProviderValue,
  isValidCarrierRecord,
  parseCarrierSource,
} from './carriers-shared';

const prisma = new PrismaClient();

function printHeader(title: string): void {
  console.log(`\n=== ${title} ===`);
}

function printExamples(groups: string[]): void {
  if (groups.length === 0) {
    console.log('- none');
    return;
  }

  for (const line of groups) {
    console.log(`- ${line}`);
  }
}

async function main() {
  const parsed = parseCarrierSource(SOURCE_JSON_FILE);
  const valid = parsed.filter(isValidCarrierRecord);
  const t3b = valid.filter((record) => record.cliente === 'T3B');
  const nonT3b = valid.filter((record) => record.cliente !== 'T3B');

  const countsByClient = new Map<string, number>();
  let withoutClient = 0;
  let withoutIdUnidad = 0;
  let withoutRegion = 0;

  for (const record of parsed) {
    const clientKey = record.cliente ?? '(sin cliente)';
    countsByClient.set(clientKey, (countsByClient.get(clientKey) ?? 0) + 1);
    if (record.cliente == null) withoutClient++;
    if (!record.idUnidad) withoutIdUnidad++;
    if (record.region == null) withoutRegion++;
  }

  const duplicatesGlobal = {
    idUnidad: buildDuplicateGroups(valid, (record) => record.idUnidad),
    placa: buildDuplicateGroups(valid, (record) => extractPlaca(record.idUnidad)),
    altan: buildDuplicateGroups(valid, (record) => getProviderValue(record, 'altan')),
    globalstar: buildDuplicateGroups(valid, (record) => getProviderValue(record, 'globalstar'), { ignoreSpecial: true }),
    multicarrier: buildDuplicateGroups(valid, (record) => getProviderValue(record, 'multicarrier')),
    orion: buildDuplicateGroups(valid, (record) => getProviderValue(record, 'orion')),
  };

  const duplicatesT3b = {
    idUnidad: buildDuplicateGroups(t3b, (record) => record.idUnidad),
    placa: buildDuplicateGroups(t3b, (record) => extractPlaca(record.idUnidad)),
    altan: buildDuplicateGroups(t3b, (record) => getProviderValue(record, 'altan')),
    globalstar: buildDuplicateGroups(t3b, (record) => getProviderValue(record, 'globalstar'), { ignoreSpecial: true }),
    multicarrier: buildDuplicateGroups(t3b, (record) => getProviderValue(record, 'multicarrier')),
    orion: buildDuplicateGroups(t3b, (record) => getProviderValue(record, 'orion')),
  };

  const [dbUnitsByClient, dbCredentialsByProvider, dbNonT3bUnitCount, dbNonT3bCredentialCount, dbT3bUnits] =
    await Promise.all([
      prisma.carrierUnit.groupBy({
        by: ['cliente'],
        _count: { _all: true },
        orderBy: { cliente: 'asc' },
      }),
      prisma.carrierCredential.groupBy({
        by: ['provider'],
        _count: { _all: true },
        orderBy: { provider: 'asc' },
      }),
      prisma.carrierUnit.count({
        where: {
          OR: [{ cliente: null }, { cliente: { not: 'T3B' } }],
        },
      }),
      prisma.carrierCredential.count({
        where: {
          unit: {
            OR: [{ cliente: null }, { cliente: { not: 'T3B' } }],
          },
        },
      }),
      prisma.carrierUnit.findMany({
        where: { cliente: 'T3B' },
        select: { idUnidad: true },
      }),
    ]);

  const jsonT3bIds = new Set(t3b.map((record) => record.idUnidad));
  const dbT3bIds = new Set(dbT3bUnits.map((row) => row.idUnidad));
  const t3bInDb = t3b.filter((record) => dbT3bIds.has(record.idUnidad)).length;
  const t3bMissingInDb = t3b.filter((record) => !dbT3bIds.has(record.idUnidad)).length;
  const dbT3bNotInJson = [...dbT3bIds].filter((idUnidad) => !jsonT3bIds.has(idUnidad)).length;

  printHeader('SOURCE');
  console.log(`- file: ${SOURCE_JSON_FILE}`);
  console.log(`- total records: ${parsed.length}`);
  console.log(`- valid records: ${valid.length}`);
  console.log(`- total T3B: ${t3b.length}`);
  console.log(`- total non-T3B: ${nonT3b.length}`);
  console.log(`- records without cliente: ${withoutClient}`);
  console.log(`- records without id_unidad: ${withoutIdUnidad}`);
  console.log(`- records without region: ${withoutRegion}`);

  printHeader('SOURCE BY CLIENT');
  for (const [client, count] of [...countsByClient.entries()].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))) {
    console.log(`- ${client}: ${count}`);
  }

  printHeader('GLOBAL DUPLICATES');
  console.log(`- id_unidad groups: ${duplicatesGlobal.idUnidad.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.idUnidad));
  console.log(`- placa groups: ${duplicatesGlobal.placa.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.placa));
  console.log(`- altan.msisdn groups: ${duplicatesGlobal.altan.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.altan));
  console.log(`- globalstar.esn groups (special ignored): ${duplicatesGlobal.globalstar.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.globalstar));
  console.log(`- multicarrier.id groups: ${duplicatesGlobal.multicarrier.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.multicarrier));
  console.log(`- orion.iccid groups: ${duplicatesGlobal.orion.length}`);
  printExamples(formatDuplicateGroups(duplicatesGlobal.orion));

  printHeader('T3B DUPLICATES');
  console.log(`- id_unidad groups: ${duplicatesT3b.idUnidad.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.idUnidad));
  console.log(`- placa groups: ${duplicatesT3b.placa.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.placa));
  console.log(`- altan.msisdn groups: ${duplicatesT3b.altan.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.altan));
  console.log(`- globalstar.esn groups (special ignored): ${duplicatesT3b.globalstar.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.globalstar));
  console.log(`- multicarrier.id groups: ${duplicatesT3b.multicarrier.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.multicarrier));
  console.log(`- orion.iccid groups: ${duplicatesT3b.orion.length}`);
  printExamples(formatDuplicateGroups(duplicatesT3b.orion));

  printHeader('DB CARRIER TABLES');
  console.log('- CarrierUnit by cliente:');
  for (const row of dbUnitsByClient) {
    console.log(`- ${(row.cliente ?? '(sin cliente)')}: ${row._count._all}`);
  }
  console.log('- CarrierCredential by provider:');
  for (const row of dbCredentialsByProvider) {
    console.log(`- ${row.provider}: ${row._count._all}`);
  }
  console.log(`- CarrierUnit not exact cliente=T3B: ${dbNonT3bUnitCount}`);
  console.log(`- CarrierCredential linked to non-T3B units: ${dbNonT3bCredentialCount}`);

  printHeader('T3B JSON VS DB');
  console.log(`- JSON T3B units already in DB: ${t3bInDb}`);
  console.log(`- JSON T3B units missing in DB: ${t3bMissingInDb}`);
  console.log(`- DB T3B units not present in JSON: ${dbT3bNotInJson}`);

  printHeader('SOURCE PROVIDER COVERAGE');
  for (const provider of PROVIDERS) {
    const count = valid.filter((record) => getProviderValue(record, provider) != null).length;
    console.log(`- ${provider}: ${count}`);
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
