import { PrismaClient } from '@prisma/client';
import * as fs from 'fs';
import * as path from 'path';

const prisma = new PrismaClient();

const TECHNICIANS = [
  'Alfredo Montoya',
  'Angel Lara',
  'Angel Perez',
  'Alejandro Garcia',
  'Berenice Cortina',
  'Brandon Trejo',
  'Bryan Melgoza',
  'Diego Galicia',
  'Diego Turcio',
  'Efrain Avelino',
  'Jorge Martinez',
  'Gilberto Arellano',
  'Gustavo Cruz',
  'Jared Gonzalez',
  'Jesus Pancho',
  'Jesus Jimenez',
  'Omar Salgado',
  'Osvaldo Martinez',
  'Rodolfo Hernandez',
  'Ramon Hernandez',
  'Sergio Perez',
  'Sofrionio Gonalez',
  'Uziel Hernandez',
  'Daniel Gonzalez',
  'Ruben Alcantara',
  'Israel Saucedo',
  'Gerardo Paredes',
  'Yair Bermudez',
];

interface CedisEntry {
  cedis: string;
  state: string;
  municipality: string;
  address?: string;
  lat?: number;
  lng?: number;
  active?: boolean;
}

async function main() {
  const cedisRaw: CedisEntry[] = JSON.parse(
    fs.readFileSync(path.join(process.cwd(), 'data', 'cedis-locations.json'), 'utf-8')
  );

  // Upsert technicians
  let techCount = 0;
  for (const name of TECHNICIANS) {
    await prisma.technician.upsert({
      where: { name },
      update: {},
      create: { name, active: true },
    });
    techCount++;
  }
  console.log(`✓ Técnicos: ${techCount} upserted`);

  // Upsert CEDIS
  let cedisCount = 0;
  for (const entry of cedisRaw) {
    if (entry.active === false) continue;
    await prisma.cedis.upsert({
      where: { name: entry.cedis },
      update: {
        municipality: entry.municipality ?? null,
        state: entry.state ?? null,
        address: entry.address ?? null,
        latitude: entry.lat ?? null,
        longitude: entry.lng ?? null,
      },
      create: {
        name: entry.cedis,
        municipality: entry.municipality ?? null,
        state: entry.state ?? null,
        address: entry.address ?? null,
        latitude: entry.lat ?? null,
        longitude: entry.lng ?? null,
        active: true,
      },
    });
    cedisCount++;
  }
  console.log(`✓ CEDIS: ${cedisCount} upserted`);
  console.log('✓ Vehicles: skipped (no catalog yet)');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
