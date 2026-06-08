import * as fs from 'fs';
import * as path from 'path';
import {
  DATA_BACKUPS_DIR,
  DB_FILE,
  PRISMA_BACKUPS_DIR,
  SOURCE_JSON_FILE,
  ensureDir,
  fileExists,
  timestampNow,
} from './carriers-shared';

function copyFile(source: string, destination: string): void {
  fs.copyFileSync(source, destination);
}

function main() {
  if (!fileExists(DB_FILE)) {
    throw new Error(`Database file not found: ${DB_FILE}`);
  }

  ensureDir(PRISMA_BACKUPS_DIR);
  ensureDir(DATA_BACKUPS_DIR);

  const stamp = timestampNow();
  const dbBackup = path.join(PRISMA_BACKUPS_DIR, `dev.before-carriers-t3b.${stamp}.db`);
  copyFile(DB_FILE, dbBackup);

  console.log('Carrier backup complete:');
  console.log(`- prisma/dev.db -> ${dbBackup}`);

  if (fileExists(SOURCE_JSON_FILE)) {
    const jsonBackup = path.join(DATA_BACKUPS_DIR, `carriers_master.before-t3b.${stamp}.json`);
    copyFile(SOURCE_JSON_FILE, jsonBackup);
    console.log(`- data/carriers_master.json -> ${jsonBackup}`);
  } else {
    console.log(`- data/carriers_master.json not found, skipped JSON backup`);
  }
}

try {
  main();
} catch (error) {
  console.error(error instanceof Error ? error.message : error);
  process.exit(1);
}
