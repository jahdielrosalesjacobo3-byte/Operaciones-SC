'use server';

import { headers } from 'next/headers';
import { redirect } from 'next/navigation';

import { verifyCredentials } from './credentials';
import { safeInternalPath } from './paths';
import { createSession, destroySession } from './session';

export interface LoginFormState {
  error: string | null;
}

// ── Rate limit en memoria ─────────────────────────────────────────────────────
// Suficiente para la fase interna inicial (un solo proceso Node). NO sustituye
// un almacenamiento compartido (Redis/DB) si la app escala horizontalmente:
// cada réplica tendría su propio contador.

const MAX_ATTEMPTS = 5;
const WINDOW_MS = 5 * 60 * 1000;

const attempts = new Map<string, { count: number; resetAt: number }>();

function isRateLimited(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) return false;
  return entry.count >= MAX_ATTEMPTS;
}

function registerFailedAttempt(key: string): void {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt <= now) {
    attempts.set(key, { count: 1, resetAt: now + WINDOW_MS });
    return;
  }
  entry.count += 1;
}

function clearAttempts(key: string): void {
  attempts.delete(key);
}

async function getClientKey(): Promise<string> {
  const headerStore = await headers();
  const forwarded = headerStore.get('x-forwarded-for');
  return forwarded?.split(',')[0]?.trim() || 'local';
}

// ── Acciones ──────────────────────────────────────────────────────────────────

// Mensaje único: no revela si falló el usuario o la contraseña.
const GENERIC_ERROR = 'Credenciales inválidas. Verifica usuario y contraseña.';
const RATE_LIMIT_ERROR = 'Demasiados intentos. Espera unos minutos e intenta de nuevo.';

export async function loginAction(
  _prevState: LoginFormState,
  formData: FormData,
): Promise<LoginFormState> {
  const username = String(formData.get('username') ?? '').trim();
  const password = String(formData.get('password') ?? '');
  const from = safeInternalPath(String(formData.get('from') ?? ''));

  if (!username || !password) {
    return { error: GENERIC_ERROR };
  }

  const clientKey = await getClientKey();
  if (isRateLimited(clientKey)) {
    return { error: RATE_LIMIT_ERROR };
  }

  let valid = false;
  try {
    valid = await verifyCredentials(username, password);
  } catch (error) {
    console.error('[auth] Error verificando credenciales:', error);
    return { error: GENERIC_ERROR };
  }

  if (!valid) {
    registerFailedAttempt(clientKey);
    return { error: GENERIC_ERROR };
  }

  clearAttempts(clientKey);
  await createSession(username);
  redirect(from);
}

export async function logoutAction(): Promise<void> {
  await destroySession();
  redirect('/login');
}
