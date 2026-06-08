'use server';

import { prisma } from '@/lib/prisma';
import { revalidatePath } from 'next/cache';

function str(formData: FormData, key: string): string | null {
  const v = formData.get(key);
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t === '' ? null : t;
}

export async function createPlanning(formData: FormData) {
  const fechaRaw = str(formData, 'fechaPlaneada');
  const fechaParsed = fechaRaw ? new Date(fechaRaw) : null;
  const fechaPlaneada = fechaParsed && !isNaN(fechaParsed.getTime()) ? fechaParsed : null;

  await prisma.planning.create({
    data: {
      actividad:    str(formData, 'actividad'),
      numOds:       str(formData, 'numOds'),
      cedis:        str(formData, 'cedis'),
      ciudad:       str(formData, 'ciudad'),
      estado:       str(formData, 'estado'),
      semana:       str(formData, 'semana'),
      fechaPlaneada,
      responsable:  str(formData, 'responsable'),
      apoyo:        str(formData, 'apoyo'),
      vehiculo:     str(formData, 'vehiculo'),
      materiales:   str(formData, 'materiales'),
      documentos:   str(formData, 'documentos'),
      status:       str(formData, 'status') ?? 'PENDIENTE',
      prioridad:    str(formData, 'prioridad'),
      observaciones: str(formData, 'observaciones'),
    },
  });

  revalidatePath('/planeacion');
}

export async function deletePlanningAction(formData: FormData) {
  const raw = formData.get('id');
  if (typeof raw !== 'string') return;
  const id = parseInt(raw, 10);
  if (isNaN(id)) return;
  await prisma.planning.delete({ where: { id } });
  revalidatePath('/planeacion');
}
