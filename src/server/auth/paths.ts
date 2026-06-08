/**
 * Reglas de rutas públicas y saneado de redirects. Módulo edge-safe:
 * lo importan tanto middleware.ts como las server actions.
 */

export const SESSION_COOKIE_NAME = 'ops_session';

/** Rutas accesibles sin sesión. /api/auth cubre el handshake OIDC con Entra. */
const PUBLIC_PATHS = ['/login', '/api/health', '/api/auth'];

export function isPublicPath(pathname: string): boolean {
  return PUBLIC_PATHS.some(
    (publicPath) => pathname === publicPath || pathname.startsWith(`${publicPath}/`),
  );
}

/**
 * Acepta únicamente rutas internas: deben empezar con "/" y no ser
 * protocol-relative ("//host") ni apuntar de vuelta a /login.
 * Devuelve el fallback en cualquier otro caso (anti open-redirect).
 */
export function safeInternalPath(from: string | null | undefined, fallback = '/dashboard'): string {
  if (!from) return fallback;
  if (!from.startsWith('/') || from.startsWith('//') || from.startsWith('/\\')) return fallback;
  if (from === '/login' || from.startsWith('/login?') || from.startsWith('/login/')) return fallback;
  return from;
}
