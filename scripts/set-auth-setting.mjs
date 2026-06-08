#!/usr/bin/env node
/**
 * Configura los parámetros de SSO (tabla AuthSetting), sin tocar .env.
 *
 * Uso:
 *   node scripts/set-auth-setting.mjs <clave> <valor>
 *   node scripts/set-auth-setting.mjs --list
 *
 * Claves usadas por el SSO con Entra ID (cliente público + PKCE, sin secret):
 *   azureClientId     Id. de aplicación (App Registration)
 *   azureTenantId     Id. de inquilino
 *   azureRedirectUri  Callback OIDC; debe registrarse idéntico en Entra
 */

import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();
const [keyArg, value] = process.argv.slice(2);

if (keyArg === '--list') {
  const rows = await prisma.authSetting.findMany({ orderBy: { key: 'asc' } });
  for (const row of rows) console.log(`${row.key} = ${row.value}`);
  if (rows.length === 0) console.log('(sin configuración)');
  await prisma.$disconnect();
  process.exit(0);
}

if (!keyArg || !value) {
  console.error('Uso: node scripts/set-auth-setting.mjs <clave> <valor> | --list');
  process.exit(1);
}

await prisma.authSetting.upsert({
  where: { key: keyArg },
  create: { key: keyArg, value },
  update: { value },
});
console.log(`${keyArg} actualizado.`);
await prisma.$disconnect();
