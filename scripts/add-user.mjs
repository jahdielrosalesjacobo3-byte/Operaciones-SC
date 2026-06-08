#!/usr/bin/env node
/**
 * Alta/actualización de usuarios en la allowlist de acceso (tabla User).
 *
 * Uso:
 *   node scripts/add-user.mjs <email> "<nombre>" [rol] [--inactive]
 *
 * Ejemplos:
 *   node scripts/add-user.mjs maria@securecorp.com "María López" operador
 *   node scripts/add-user.mjs ex@securecorp.com "Ex Empleado" operador --inactive
 *
 * El login lo hace Entra ID; esta tabla solo decide quién tiene acceso (active).
 */

import { PrismaClient } from '@prisma/client';

const [email, name, roleArg, flag] = process.argv.slice(2);

if (!email || !name) {
  console.error('Uso: node scripts/add-user.mjs <email> "<nombre>" [rol] [--inactive]');
  process.exit(1);
}

const role = roleArg && !roleArg.startsWith('--') ? roleArg : 'operador';
const active = flag !== '--inactive' && roleArg !== '--inactive';

const prisma = new PrismaClient();

const user = await prisma.user.upsert({
  where: { email: email.toLowerCase() },
  create: { email: email.toLowerCase(), name, role, active },
  update: { name, role, active },
});

console.log(`Usuario ${user.active ? 'activo' : 'INACTIVO'}: ${user.email} (${user.name}, rol: ${user.role})`);
await prisma.$disconnect();
