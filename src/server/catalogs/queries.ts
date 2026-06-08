// Domain: catalogs

import { prisma } from '@/lib/prisma';

export async function getActiveTechnicians() {
  return prisma.technician.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function getAllTechnicians() {
  return prisma.technician.findMany({ orderBy: { name: 'asc' } });
}

export async function getActiveCedis() {
  return prisma.cedis.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function getAllCedis() {
  return prisma.cedis.findMany({ orderBy: { name: 'asc' } });
}

export async function getActiveVehicles() {
  return prisma.vehicle.findMany({ where: { active: true }, orderBy: { name: 'asc' } });
}

export async function getAllVehicles() {
  return prisma.vehicle.findMany({ orderBy: { name: 'asc' } });
}
