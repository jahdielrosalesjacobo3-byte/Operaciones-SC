import { cookies } from 'next/headers';
import { NextResponse, type NextRequest } from 'next/server';

import { prisma } from '@/lib/prisma';
import {
  completeAzureLogin,
  isAzureConfigured,
  OIDC_FROM_COOKIE,
  OIDC_STATE_COOKIE,
  OIDC_VERIFIER_COOKIE,
} from '@/server/auth/azure';
import { safeInternalPath } from '@/server/auth/paths';
import { createSession } from '@/server/auth/session';

type SsoError = 'sso' | 'unauthorized';

export type AzureCallbackResult =
  | { ok: true; redirectTo: string }
  | { ok: false; error: SsoError };

function clearOidcCookies(response: NextResponse) {
  response.cookies.delete(OIDC_STATE_COOKIE);
  response.cookies.delete(OIDC_VERIFIER_COOKIE);
  response.cookies.delete(OIDC_FROM_COOKIE);
}

function loginRedirectResponse(request: NextRequest, error: SsoError) {
  const response = NextResponse.redirect(new URL(`/login?error=${error}`, request.url));
  clearOidcCookies(response);
  return response;
}

/** Indica si la ruta recibe el retorno OIDC cuando el redirect URI apunta a /dashboard. */
export function isDashboardOAuthCallback(pathname: string, searchParams: URLSearchParams): boolean {
  return pathname === '/dashboard' && searchParams.has('code') && searchParams.has('state');
}

async function clearOidcCookieStore() {
  const cookieStore = await cookies();
  cookieStore.delete(OIDC_STATE_COOKIE);
  cookieStore.delete(OIDC_VERIFIER_COOKIE);
  cookieStore.delete(OIDC_FROM_COOKIE);
}

/**
 * Completa el handshake OIDC: valida el id_token, provisiona usuario y crea sesión.
 * Usable desde route handlers y server components.
 */
export async function completeAzureAuth(callbackUrl: URL): Promise<AzureCallbackResult> {
  if (!(await isAzureConfigured())) {
    return { ok: false, error: 'sso' };
  }

  const cookieStore = await cookies();
  const state = cookieStore.get(OIDC_STATE_COOKIE)?.value;
  const codeVerifier = cookieStore.get(OIDC_VERIFIER_COOKIE)?.value;
  if (!state || !codeVerifier) {
    return { ok: false, error: 'sso' };
  }

  let identity;
  try {
    identity = await completeAzureLogin(callbackUrl, state, codeVerifier);
  } catch (error) {
    console.error('[auth] Callback de Entra rechazado:', error);
    return { ok: false, error: 'sso' };
  }
  if (!identity) {
    return { ok: false, error: 'sso' };
  }

  const user = await prisma.user.upsert({
    where: { email: identity.email },
    create: {
      email: identity.email,
      name: identity.name ?? identity.email.split('@')[0],
      role: 'operador',
      active: true,
    },
    update: identity.name ? { name: identity.name } : {},
  });
  if (!user.active) {
    console.warn(`[auth] Acceso denegado (usuario dado de baja): ${identity.email}`);
    return { ok: false, error: 'unauthorized' };
  }

  await createSession(user.email);

  const from = safeInternalPath(cookieStore.get(OIDC_FROM_COOKIE)?.value);
  await clearOidcCookieStore();

  return { ok: true, redirectTo: from };
}

/** Route handler: valida el callback OIDC y redirige al destino interno. */
export async function processAzureCallback(request: NextRequest): Promise<NextResponse> {
  const result = await completeAzureAuth(request.nextUrl);
  if (!result.ok) {
    return loginRedirectResponse(request, result.error);
  }

  const response = NextResponse.redirect(new URL(result.redirectTo, request.url));
  clearOidcCookies(response);
  return response;
}
