import * as fs from 'fs';
import * as path from 'path';
import { fileURLToPath } from 'url';
import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_FILE = path.join(__dirname, '..', 'data', 'carriers_master.json');
const CEDIS_FILE = path.join(__dirname, '..', 'data', 'cedis-locations.json');

const PROVIDER_IDENTIFIER_TYPE: Record<string, string> = {
  altan: 'msisdn',
  globalstar: 'esn',
  multicarrier: 'id',
  orion: 'iccid',
};

interface CarrierEntry {
  id_unidad: string;
  cliente?: string;
  region?: string;
  ot?: string;
  carriers?: Record<string, Record<string, string>>;
}

interface CedisEntry {
  cedis: string;
  region: number | null;
}

function isValidRecord(r: unknown): r is CarrierEntry {
  if (!r || typeof r !== 'object') return false;
  const rec = r as Record<string, unknown>;
  return typeof rec['id_unidad'] === 'string' && rec['id_unidad'].trim() !== '';
}

function buildCedisMap(cedisFile: string): Map<number, string> {
  const raw: unknown = JSON.parse(fs.readFileSync(cedisFile, 'utf-8'));
  const map = new Map<number, string>();
  if (!Array.isArray(raw)) return map;
  for (const entry of raw as CedisEntry[]) {
    if (entry.region != null && typeof entry.region === 'number') {
      map.set(entry.region, entry.cedis);
    }
  }
  return map;
}

function extractPlaca(idUnidad: string): string | null {
  const segments = idUnidad.split('/');
  if (segments.length < 3) return null;
  const placa = segments[2].trim();
  return placa.length > 0 ? placa : null;
}

function resolveCedis(region: string | undefined, cedisMap: Map<number, string>): string | null {
  if (!region) return null;
  const code = parseInt(region, 10);
  if (isNaN(code)) return null;
  return cedisMap.get(code) ?? null;
}

async function main() {
  if (!fs.existsSync(DATA_FILE)) {
    console.error(`File not found: ${DATA_FILE}`);
    process.exit(1);
  }

  const cedisMap = fs.existsSync(CEDIS_FILE)
    ? buildCedisMap(CEDIS_FILE)
    : new Map<number, string>();

  console.log(`CEDIS map loaded: ${cedisMap.size} entries`);

  const raw: unknown = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  if (!Array.isArray(raw)) {
    console.error('Expected JSON array at root');
    process.exit(1);
  }

  const records = raw.filter(isValidRecord);
  console.log(`Records found: ${records.length} / ${raw.length}\n`);

  let unitsUpserted = 0;
  let credentialsUpserted = 0;
  let credentialsSkipped = 0;
  let placaExtracted = 0;
  let placaMissing = 0;
  let regionResolved = 0;
  let regionUnresolved = 0;
  const unresolvedRegions = new Map<string, number>();
  const placaExamples: string[] = [];

  for (const record of records) {
    const placa = extractPlaca(record.id_unidad.trim());
    const cedisName = resolveCedis(record.region, cedisMap);
    const resolved = cedisName !== null;

    if (placa) {
      placaExtracted++;
      if (placaExamples.length < 5) placaExamples.push(`${record.id_unidad} → ${placa}`);
    } else {
      placaMissing++;
    }

    if (resolved) {
      regionResolved++;
    } else {
      regionUnresolved++;
      const key = record.region ?? '(sin región)';
      unresolvedRegions.set(key, (unresolvedRegions.get(key) ?? 0) + 1);
    }

    const unit = await prisma.carrierUnit.upsert({
      where: { idUnidad: record.id_unidad.trim() },
      create: {
        idUnidad: record.id_unidad.trim(),
        cliente: record.cliente?.trim() || null,
        region: record.region?.trim() || null,
        ot: record.ot?.trim() || null,
        placa,
        cedisName,
        regionResolved: resolved,
      },
      update: {
        cliente: record.cliente?.trim() || null,
        region: record.region?.trim() || null,
        ot: record.ot?.trim() || null,
        placa,
        cedisName,
        regionResolved: resolved,
      },
    });
    unitsUpserted++;

    for (const [provider, creds] of Object.entries(record.carriers ?? {})) {
      const identifierType = PROVIDER_IDENTIFIER_TYPE[provider];
      if (!identifierType) {
        console.warn(`  Unknown provider "${provider}" for ${record.id_unidad} — skipping`);
        continue;
      }

      const rawValue = creds[identifierType];
      if (rawValue == null || rawValue.trim() === '') {
        credentialsSkipped++;
        continue;
      }

      await prisma.carrierCredential.upsert({
        where: { unitId_provider: { unitId: unit.id, provider } },
        create: {
          unitId: unit.id,
          provider,
          identifierType,
          identifierValue: rawValue.trim(),
        },
        update: {
          identifierType,
          identifierValue: rawValue.trim(),
        },
      });
      credentialsUpserted++;
    }
  }

  // Top unresolved regions
  const topUnresolved = [...unresolvedRegions.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 10);

  console.log('=== IMPORT COMPLETE ===');
  console.log(`  Units upserted:         ${unitsUpserted}`);
  console.log(`  Credentials upserted:   ${credentialsUpserted}`);
  console.log(`  Credentials skipped:    ${credentialsSkipped} (empty values)`);
  console.log('');
  console.log('=== PLACA ===');
  console.log(`  Con placa extraída:     ${placaExtracted}`);
  console.log(`  Sin placa (no 3 segmentos): ${placaMissing}`);
  console.log('  Ejemplos:');
  for (const ex of placaExamples) console.log(`    ${ex}`);
  console.log('');
  console.log('=== CEDIS RESOLUTION ===');
  console.log(`  Regiones resueltas:     ${regionResolved}`);
  console.log(`  Regiones sin resolver:  ${regionUnresolved}`);
  if (topUnresolved.length > 0) {
    console.log('  Top sin resolver:');
    for (const [region, count] of topUnresolved) {
      console.log(`    ${region.padEnd(12)} ${count} unidades`);
    }
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
