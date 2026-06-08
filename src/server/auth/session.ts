import { cookies } from 'next/headers';

import { SESSION_COOKIE_NAME } from './paths';
import { createSessionToken, verifySessionToken, type SessionPayload } from './token';

/** Vida de la sesión: 8 horas. */
export const SESSION_MAX_AGE_SECONDS = 8 * 60 * 60;

function getSecret(): string {
  const secret = process.env.OPS_AUTH_SECRET;
  if (!secret || secret.length < 32) {
    // Fail-closed: sin secret válido no se emiten ni aceptan sesiones.
    throw new Error('OPS_AUTH_SECRET no configurado (mínimo 32 caracteres)');
  }
  return secret;
}

export async function createSession(username: string): Promise<void> {
  const token = await createSessionToken(getSecret(), username, SESSION_MAX_AGE_SECONDS);
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: SESSION_MAX_AGE_SECONDS,
  });
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  try {
    return await verifySessionToken(getSecret(), token);
  } catch {
    return null;
  }
}

export async function destroySession(): Promise<void> {
  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE_NAME, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}
