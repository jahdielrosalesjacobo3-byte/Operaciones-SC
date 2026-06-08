/**
 * Token de sesión stateless: `base64url(payload).base64url(hmac)`.
 * Firmado con HMAC-SHA256 vía Web Crypto (`globalThis.crypto.subtle`), que
 * existe tanto en el runtime Edge del middleware como en Node ≥18, así un solo
 * módulo sirve para firmar (server actions) y verificar (middleware).
 * Sin JWT: el payload solo lleva usuario y expiración.
 */

export interface SessionPayload {
  /** Usuario operacional autenticado. */
  sub: string;
  /** Expiración en epoch seconds. */
  exp: number;
}

const encoder = new TextEncoder();

function base64UrlEncode(bytes: Uint8Array): string {
  let binary = '';
  for (const b of bytes) binary += String.fromCharCode(b);
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function base64UrlDecode(value: string): Uint8Array | null {
  try {
    const padded = value.replace(/-/g, '+').replace(/_/g, '/');
    const binary = atob(padded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  } catch {
    return null;
  }
}

async function importHmacKey(secret: string): Promise<CryptoKey> {
  return crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify'],
  );
}

export async function createSessionToken(
  secret: string,
  username: string,
  maxAgeSeconds: number,
): Promise<string> {
  const payload: SessionPayload = {
    sub: username,
    exp: Math.floor(Date.now() / 1000) + maxAgeSeconds,
  };
  const payloadPart = base64UrlEncode(encoder.encode(JSON.stringify(payload)));
  const key = await importHmacKey(secret);
  const signature = await crypto.subtle.sign('HMAC', key, encoder.encode(payloadPart));
  return `${payloadPart}.${base64UrlEncode(new Uint8Array(signature))}`;
}

/** Devuelve el payload si la firma es válida y no expiró; null en caso contrario. */
export async function verifySessionToken(
  secret: string,
  token: string,
): Promise<SessionPayload | null> {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payloadPart, signaturePart] = parts;

  const signatureBytes = base64UrlDecode(signaturePart);
  if (!signatureBytes) return null;

  const key = await importHmacKey(secret);
  // crypto.subtle.verify hace la comparación en tiempo constante.
  const valid = await crypto.subtle.verify(
    'HMAC',
    key,
    signatureBytes as BufferSource,
    encoder.encode(payloadPart),
  );
  if (!valid) return null;

  const payloadBytes = base64UrlDecode(payloadPart);
  if (!payloadBytes) return null;

  let payload: SessionPayload;
  try {
    payload = JSON.parse(new TextDecoder().decode(payloadBytes)) as SessionPayload;
  } catch {
    return null;
  }

  if (typeof payload.sub !== 'string' || typeof payload.exp !== 'number') return null;
  if (payload.exp <= Math.floor(Date.now() / 1000)) return null;

  return payload;
}
