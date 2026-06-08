'use server';

// Domain: viaticos

import { prisma } from '@/server/prisma/client';
import { revalidatePath } from 'next/cache';

function num(fd: FormData, key: string): number {
  return parseFloat((fd.get(key) as string | null) ?? '0') || 0;
}
function str(fd: FormData, key: string): string | null {
  const v = (fd.get(key) as string | null)?.trim();
  return v || null;
}

export async function createViatico(formData: FormData) {
  const otId = parseInt(formData.get('otId') as string, 10);
  const medioPagoId = parseInt(formData.get('medioPagoId') as string, 10);
  const fecha = formData.get('fecha') as string;
  if (isNaN(otId) || isNaN(medioPagoId) || !fecha) return;

  const alimentos  = num(formData, 'alimentos');
  const transporte = num(formData, 'transporte');
  const gasolina   = num(formData, 'gasolina');
  const casetas    = num(formData, 'casetas');
  const hospedaje  = num(formData, 'hospedaje');
  const aditiva    = num(formData, 'aditiva');
  const total = alimentos + transporte + gasolina + casetas + hospedaje + aditiva;

  await prisma.viatico.create({
    data: {
      otId,
      medioPagoId,
      fecha: new Date(fecha),
      ticket: str(formData, 'ticket'),
      solicitante: str(formData, 'solicitante'),
      alimentos,
      transporte,
      gasolina,
      casetas,
      hospedaje,
      aditiva,
      justificacion: str(formData, 'justificacion'),
      total,
    },
  });
  revalidatePath('/viaticos');
}

export async function deleteViatico(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  await prisma.viatico.delete({ where: { id } });
  revalidatePath('/viaticos');
}

// ── OtCatalogo ────────────────────────────────────────────────────────────────

export async function createOtCatalogo(formData: FormData) {
  const ot = str(formData, 'ot');
  const proyecto = str(formData, 'proyecto');
  if (!ot || !proyecto) return;
  await prisma.otCatalogo.create({
    data: { ot, proyecto, cliente: str(formData, 'cliente') },
  });
  revalidatePath('/catalogos');
  revalidatePath('/viaticos');
}

export async function toggleOtCatalogoActive(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  const row = await prisma.otCatalogo.findUnique({ where: { id }, select: { activo: true } });
  if (!row) return;
  await prisma.otCatalogo.update({ where: { id }, data: { activo: !row.activo } });
  revalidatePath('/catalogos');
  revalidatePath('/viaticos');
}

// ── MedioPago ─────────────────────────────────────────────────────────────────

export async function createMedioPago(formData: FormData) {
  const nombre = str(formData, 'nombre');
  if (!nombre) return;
  await prisma.medioPago.create({ data: { nombre } });
  revalidatePath('/catalogos');
  revalidatePath('/viaticos');
}

export async function toggleMedioPagoActive(formData: FormData) {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  const row = await prisma.medioPago.findUnique({ where: { id }, select: { activo: true } });
  if (!row) return;
  await prisma.medioPago.update({ where: { id }, data: { activo: !row.activo } });
  revalidatePath('/catalogos');
  revalidatePath('/viaticos');
}
