import { readFileSync } from 'fs';
import { join } from 'path';

import { normalizeSearchText } from '@/shared/utils/text';

export interface CedisLocation {
  cedis: string;
  slug: string;
  lat: number;
  lng: number;
  active: boolean;
  region?: number;
  ot?: number;
  units?: number;
  address?: string;
  state?: string;
  municipality?: string;
  type?: string;
  aliases?: string[];
  needsReview?: boolean;
}

export function loadCedisLocations(): CedisLocation[] {
  return JSON.parse(
    readFileSync(join(process.cwd(), 'data', 'cedis-locations.json'), 'utf-8'),
  ) as CedisLocation[];
}

export function normalizeGeoLabel(value: string): string {
  return normalizeSearchText(value);
}
