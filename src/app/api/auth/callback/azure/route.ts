import { type NextRequest } from 'next/server';

import { processAzureCallback } from '@/server/auth/azure-callback';

/** Callback OIDC en /api/auth/callback/azure (redirect URI alternativo). */
export async function GET(request: NextRequest) {
  return processAzureCallback(request);
}
