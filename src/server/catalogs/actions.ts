'use server';

// Domain: catalogs

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

function str(fd: FormData, key: string) {
  const v = (fd.get(key) as string | null)?.trim();
  return v || null;
}

// ── Technician ────────────────────────────────────────────────────────────────

export async function createTechnician(formData: FormData) {
  const name = str(formData, 'name');
  if (!name) return;
  await prisma.technician.create({
    data: {
      name,
      phone:    str(formData, 'phone'),
      specialty: str(formData, 'specialty'),
      baseCedis: str(formData, 'baseCedis'),
    },
  });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}

export async function toggleTechnicianActive(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  const row = await prisma.technician.findUnique({ where: { id }, select: { active: true } });
  if (!row) return;
  await prisma.technician.update({ where: { id }, data: { active: !row.active } });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}

// ── Cedis ─────────────────────────────────────────────────────────────────────

export async function createCedis(formData: FormData) {
  const name = str(formData, 'name');
  if (!name) return;
  await prisma.cedis.create({
    data: {
      name,
      municipality: str(formData, 'municipality'),
      state:        str(formData, 'state'),
      address:      str(formData, 'address'),
    },
  });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}

export async function toggleCedisActive(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  const row = await prisma.cedis.findUnique({ where: { id }, select: { active: true } });
  if (!row) return;
  await prisma.cedis.update({ where: { id }, data: { active: !row.active } });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}

// ── Vehicle ───────────────────────────────────────────────────────────────────

export async function createVehicle(formData: FormData) {
  const name = str(formData, 'name');
  if (!name) return;
  await prisma.vehicle.create({
    data: {
      name,
      plate: str(formData, 'plate'),
      type:  str(formData, 'type'),
    },
  });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}

export async function toggleVehicleActive(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  const row = await prisma.vehicle.findUnique({ where: { id }, select: { active: true } });
  if (!row) return;
  await prisma.vehicle.update({ where: { id }, data: { active: !row.active } });
  revalidatePath('/catalogos');
  revalidatePath('/planeacion');
}
