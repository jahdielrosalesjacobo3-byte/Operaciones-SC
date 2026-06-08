import { scrypt, timingSafeEqual } from 'node:crypto';

/**
 * Verificación de credenciales fase 1: un usuario operacional compartido en
 * variables de entorno. Sin Prisma ni dependencias externas.
 *
 * Formato de OPS_AUTH_PASSWORD_HASH (generado por scripts/generate-auth-hash.mjs):
 *   scrypt:<saltBase64>:<hashBase64>
 * Separador ":" a propósito: los archivos .env de Next expanden `$VAR`
 * (dotenv-expand), así que un separador "$" corrompería el valor al cargarse.
 * Parámetros scrypt: N=16384, r=8, p=1, keylen=64 (defaults de node:crypto).
 */

const HASH_PREFIX = 'scrypt:';

function scryptAsync(password: string, salt: Buffer): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
}

export async function verifyCredentials(
  username: string,
  password: string,
): Promise<boolean> {
  const expectedUser = process.env.OPS_AUTH_USER;
  const storedHash = process.env.OPS_AUTH_PASSWORD_HASH;
  if (!expectedUser || !storedHash || !storedHash.startsWith(HASH_PREFIX)) {
    console.error('[auth] OPS_AUTH_USER / OPS_AUTH_PASSWORD_HASH no configurados');
    return false;
  }

  const [, saltB64, hashB64] = storedHash.split(':');
  if (!saltB64 || !hashB64) return false;

  const salt = Buffer.from(saltB64, 'base64');
  const expectedHash = Buffer.from(hashB64, 'base64');
  const derived = await scryptAsync(password, salt);

  // Comparaciones en tiempo constante; se evalúan ambas para no filtrar por
  // timing si falló el usuario o la contraseña.
  const userBuffer = Buffer.from(username);
  const expectedUserBuffer = Buffer.from(expectedUser);
  const userMatches =
    userBuffer.length === expectedUserBuffer.length &&
    timingSafeEqual(userBuffer, expectedUserBuffer);
  const passwordMatches =
    derived.length === expectedHash.length && timingSafeEqual(derived, expectedHash);

  return userMatches && passwordMatches;
}
