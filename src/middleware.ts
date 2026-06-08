import { NextResponse, type NextRequest } from 'next/server';

import { isDashboardOAuthCallback } from '@/server/auth/azure-callback';
import { isPublicPath, safeInternalPath, SESSION_COOKIE_NAME } from '@/server/auth/paths';
import { verifySessionToken } from '@/server/auth/token';

/**
 * Protección de sesión. Corre en runtime Edge: la verificación del token usa
 * exclusivamente Web Crypto (src/server/auth/token.ts); nada de node:crypto.
 * Fail-closed: sin OPS_AUTH_SECRET válido ninguna sesión verifica.
 */
async function getValidSession(request: NextRequest) {
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const secret = process.env.OPS_AUTH_SECRET;
  if (!token || !secret || secret.length < 32) return null;
  return verifySessionToken(secret, token);
}

export async function middleware(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const session = await getValidSession(request);

  // Usuario autenticado no permanece en /login.
  if (session && pathname === '/login') {
    const from = safeInternalPath(request.nextUrl.searchParams.get('from'));
    return NextResponse.redirect(new URL(from, request.url));
  }

  if (session || isPublicPath(pathname) || isDashboardOAuthCallback(pathname, request.nextUrl.searchParams)) {
    return NextResponse.next();
  }

  // APIs protegidas: 401 JSON en lugar de redirect HTML.
  if (pathname.startsWith('/api/')) {
    return NextResponse.json({ error: 'No autenticado' }, { status: 401 });
  }

  const loginUrl = new URL('/login', request.url);
  loginUrl.searchParams.set('from', `${pathname}${search}`);
  return NextResponse.redirect(loginUrl);
}

export const config = {
  // Todo excepto estáticos de Next y archivos con extensión (favicon, mapas
  // de Leaflet, etc.). Las APIs sí pasan por aquí; /api/health se permite
  // dentro vía isPublicPath.
  matcher: ['/((?!_next/static|_next/image|.*\\.[\\w]+$).*)'],
};
