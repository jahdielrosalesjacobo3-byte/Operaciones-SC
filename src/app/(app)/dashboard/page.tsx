import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { DashboardPage } from '@/features/dashboard';
import { completeAzureAuth } from '@/server/auth/azure-callback';

interface DashboardRouteProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function buildOAuthCallbackUrl(
  params: Record<string, string | string[] | undefined>,
  headerList: Headers,
): URL {
  const host = headerList.get('x-forwarded-host') ?? headerList.get('host') ?? 'localhost:3000';
  const proto = headerList.get('x-forwarded-proto') ?? 'http';
  const callbackUrl = new URL(`${proto}://${host}/dashboard`);

  for (const [key, value] of Object.entries(params)) {
    if (value == null) continue;
    if (Array.isArray(value)) value.forEach((entry) => callbackUrl.searchParams.append(key, entry));
    else callbackUrl.searchParams.set(key, value);
  }

  return callbackUrl;
}

export default async function DashboardRoute({ searchParams }: DashboardRouteProps) {
  const params = await searchParams;
  const code = typeof params.code === 'string' ? params.code : null;
  const state = typeof params.state === 'string' ? params.state : null;

  if (code && state) {
    const result = await completeAzureAuth(buildOAuthCallbackUrl(params, await headers()));
    redirect(result.ok ? result.redirectTo : `/login?error=${result.error}`);
  }

  return <DashboardPage />;
}
