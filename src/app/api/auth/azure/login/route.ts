import { NextResponse, type NextRequest } from 'next/server';

import {
  isAzureConfigured,
  OIDC_COOKIE_MAX_AGE,
  OIDC_FROM_COOKIE,
  OIDC_STATE_COOKIE,
  OIDC_VERIFIER_COOKIE,
  startAzureLogin,
} from '@/server/auth/azure';
import { safeInternalPath } from '@/server/auth/paths';

/** Inicia el flujo OIDC: redirige a Microsoft con PKCE + state en cookies. */
export async function GET(request: NextRequest) {
  if (!(await isAzureConfigured())) {
    return NextResponse.redirect(new URL('/login?error=sso', request.url));
  }

  let start;
  try {
    start = await startAzureLogin();
  } catch (error) {
    console.error('[auth] No se pudo iniciar el flujo con Entra:', error);
    return NextResponse.redirect(new URL('/login?error=sso', request.url));
  }

  const from = safeInternalPath(request.nextUrl.searchParams.get('from'));
  const response = NextResponse.redirect(start.authorizationUrl);

  const cookieOptions = {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: OIDC_COOKIE_MAX_AGE,
  } as const;
  response.cookies.set(OIDC_STATE_COOKIE, start.state, cookieOptions);
  response.cookies.set(OIDC_VERIFIER_COOKIE, start.codeVerifier, cookieOptions);
  response.cookies.set(OIDC_FROM_COOKIE, from, cookieOptions);

  return response;
}
