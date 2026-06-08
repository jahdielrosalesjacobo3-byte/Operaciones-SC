#!/usr/bin/env node
/**
 * Genera el valor de OPS_AUTH_PASSWORD_HASH para .env.
 *
 * Uso:
 *   node scripts/generate-auth-hash.mjs
 *
 * Pide la contraseña dos veces sin mostrarla en pantalla (modo raw TTY) y
 * imprime únicamente el hash (scrypt N=16384, r=8, p=1, keylen=64) y un
 * OPS_AUTH_SECRET aleatorio sugerido. La contraseña nunca se imprime ni se
 * pasa por argumentos (evita fugas en historial de shell y `ps`).
 */

import { randomBytes, scrypt } from 'node:crypto';

function readHidden(promptText) {
  return new Promise((resolve, reject) => {
    if (!process.stdin.isTTY) {
      // Sin TTY (pipe/CI): leer una línea de stdin tal cual.
      let data = '';
      process.stdin.setEncoding('utf8');
      process.stdin.on('data', (chunk) => { data += chunk; });
      process.stdin.on('end', () => resolve(data.replace(/\r?\n$/, '')));
      process.stdin.on('error', reject);
      return;
    }

    process.stdout.write(promptText);
    const { stdin } = process;
    stdin.setRawMode(true);
    stdin.resume();
    stdin.setEncoding('utf8');

    let value = '';
    const onData = (char) => {
      if (char === '') { // Ctrl+C
        stdin.setRawMode(false);
        process.stdout.write('\n');
        process.exit(130);
      }
      if (char === '\r' || char === '\n') {
        stdin.setRawMode(false);
        stdin.pause();
        stdin.off('data', onData);
        process.stdout.write('\n');
        resolve(value);
        return;
      }
      if (char === '' || char === '\b') {
        value = value.slice(0, -1);
        return;
      }
      value += char;
    };
    stdin.on('data', onData);
  });
}

function scryptAsync(password, salt) {
  return new Promise((resolve, reject) => {
    scrypt(password, salt, 64, (error, derived) => {
      if (error) reject(error);
      else resolve(derived);
    });
  });
}

const password = await readHidden('Contraseña: ');
if (!password || password.length < 8) {
  console.error('La contraseña debe tener al menos 8 caracteres.');
  process.exit(1);
}
if (process.stdin.isTTY) {
  const confirmation = await readHidden('Confirma la contraseña: ');
  if (confirmation !== password) {
    console.error('Las contraseñas no coinciden.');
    process.exit(1);
  }
}

const salt = randomBytes(16);
const hash = await scryptAsync(password, salt);

// Separador ":" (no "$"): los .env de Next expanden `$VAR` y corromperían el valor.
console.log('\nAñade a tu .env (sin comillas):\n');
console.log(`OPS_AUTH_PASSWORD_HASH=scrypt:${salt.toString('base64')}:${hash.toString('base64')}`);
console.log(`\nSecret sugerido para OPS_AUTH_SECRET (genera uno distinto por entorno):\n`);
console.log(`OPS_AUTH_SECRET=${randomBytes(32).toString('base64url')}`);
