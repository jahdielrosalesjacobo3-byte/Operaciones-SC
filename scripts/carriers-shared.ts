import * as fs from 'fs';
import * as path from 'path';

export const PROVIDER_IDENTIFIER_TYPE = {
  altan: 'msisdn',
  globalstar: 'esn',
  multicarrier: 'id',
  orion: 'iccid',
} as const;

export const PROVIDERS = Object.keys(PROVIDER_IDENTIFIER_TYPE) as Array<keyof typeof PROVIDER_IDENTIFIER_TYPE>;

export const SPECIAL_VALUES = new Set(['pendiente', 'no tiene', 'x instalar']);

export interface CarrierEntry {
  id_unidad?: unknown;
  cliente?: unknown;
  region?: unknown;
  ot?: unknown;
  carriers?: unknown;
}

export interface ParsedCarrierRecord {
  idUnidad: string;
  cliente: string | null;
  region: string | null;
  ot: string | null;
  carriers: Record<string, Record<string, string>>;
}

export interface DuplicateGroup {
  key: string;
  ids: string[];
}

export const ROOT_DIR = process.cwd();
export const DB_FILE = path.join(ROOT_DIR, 'prisma', 'dev.db');
export const SOURCE_JSON_FILE = path.join(ROOT_DIR, 'data', 'carriers_master.json');
export const CANONICAL_T3B_JSON_FILE = path.join(ROOT_DIR, 'data', 'carriers', 't3b-carriers-master.json');
export const PRISMA_BACKUPS_DIR = path.join(ROOT_DIR, 'prisma', 'backups');
export const DATA_BACKUPS_DIR = path.join(ROOT_DIR, 'data', 'backups');

export function ensureDir(dirPath: string): void {
  fs.mkdirSync(dirPath, { recursive: true });
}

export function fileExists(filePath: string): boolean {
  return fs.existsSync(filePath);
}

export function timestampNow(): string {
  const now = new Date();
  const pad = (value: number) => String(value).padStart(2, '0');
  return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}-${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
}

export function loadJsonArray(filePath: string): unknown[] {
  if (!fileExists(filePath)) {
    throw new Error(`File not found: ${filePath}`);
  }

  const raw = JSON.parse(fs.readFileSync(filePath, 'utf-8')) as unknown;
  if (!Array.isArray(raw)) {
    throw new Error(`Expected JSON array at root: ${filePath}`);
  }

  return raw;
}

export function parseCarrierSource(filePath: string): ParsedCarrierRecord[] {
  return loadJsonArray(filePath).map((entry) => parseCarrierEntry(entry as CarrierEntry));
}

export function parseCarrierEntry(entry: CarrierEntry): ParsedCarrierRecord {
  return {
    idUnidad: normalizeString(entry.id_unidad),
    cliente: nullableString(entry.cliente),
    region: nullableString(entry.region),
    ot: nullableString(entry.ot),
    carriers: normalizeCarrierMap(entry.carriers),
  };
}

export function normalizeString(value: unknown): string {
  return nullableString(value) ?? '';
}

export function nullableString(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function normalizeCredentialValue(value: string | null): string | null {
  if (value == null) return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

export function isSpecialValue(value: string | null): boolean {
  if (value == null) return false;
  return SPECIAL_VALUES.has(value.trim().toLowerCase());
}

export function isValidCarrierRecord(record: ParsedCarrierRecord): boolean {
  return record.idUnidad.length > 0;
}

export function extractPlaca(idUnidad: string): string | null {
  const parts = idUnidad.split('/');
  if (parts.length < 3) return null;
  return nullableString(parts[2]);
}

export function getProviderValue(
  record: ParsedCarrierRecord,
  provider: keyof typeof PROVIDER_IDENTIFIER_TYPE,
): string | null {
  const field = PROVIDER_IDENTIFIER_TYPE[provider];
  const value = record.carriers?.[provider]?.[field];
  return normalizeCredentialValue(nullableString(value));
}

export function buildDuplicateGroups(
  records: ParsedCarrierRecord[],
  getKey: (record: ParsedCarrierRecord) => string | null,
  options?: { ignoreSpecial?: boolean },
): DuplicateGroup[] {
  const groups = new Map<string, string[]>();

  for (const record of records) {
    const key = getKey(record);
    if (!key) continue;
    if (options?.ignoreSpecial && isSpecialValue(key)) continue;

    const list = groups.get(key) ?? [];
    list.push(record.idUnidad);
    groups.set(key, list);
  }

  return [...groups.entries()]
    .filter(([, ids]) => ids.length > 1)
    .sort((a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]))
    .map(([key, ids]) => ({ key, ids }));
}

export function formatDuplicateGroups(groups: DuplicateGroup[], limit = 10): string[] {
  return groups.slice(0, limit).map((group) => `${group.key} (${group.ids.length}): ${group.ids.join(', ')}`);
}

function normalizeCarrierMap(value: unknown): Record<string, Record<string, string>> {
  if (!value || typeof value !== 'object') return {};

  const result: Record<string, Record<string, string>> = {};
  for (const [provider, rawFields] of Object.entries(value as Record<string, unknown>)) {
    if (!rawFields || typeof rawFields !== 'object') continue;
    result[provider] = {};
    for (const [field, rawValue] of Object.entries(rawFields as Record<string, unknown>)) {
      if (typeof rawValue === 'string') {
        result[provider][field] = rawValue.trim();
      }
    }
  }
  return result;
}
