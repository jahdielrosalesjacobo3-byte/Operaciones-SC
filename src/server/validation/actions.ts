'use server';

// Domain: validation

import { prisma } from '@/server/prisma/client';
import { revalidatePath } from 'next/cache';
import { CHECKLIST_MONITOREO } from '@/features/validation/types';

export interface CreateValidationResult {
  success: boolean;
  error?: string;
  id?: number;
}

interface CreateValidationInput {
  tipo: 'instalacion' | 'monitoreo';
  unidad: string;
  fecha: string;
  servicio?: string;
  tecnico?: string;
  ticket?: string;
  ot?: string;
  region?: string;
  // monitoreo: boolean values; instalacion: numeric quantities
  items: Record<string, boolean | number>;
}

const VALID_SERVICIOS = ['instalacion', 'correctivo', 'preventivo'] as const;

export async function createValidationRecord(
  input: CreateValidationInput
): Promise<CreateValidationResult> {
  try {
    const { tipo, fecha: fechaStr, items } = input;

    const unidad = (input.unidad?.trim() ?? '').toUpperCase();
    const servicio = input.servicio?.trim() || null;
    const tecnico = input.tecnico?.trim() || null;
    const ticket = input.ticket?.trim() || null;
    const ot = input.ot?.trim() || null;
    const region = input.region?.trim() || null;

    if (!unidad) return { success: false, error: 'La unidad es requerida.' };
    if (!fechaStr?.trim()) return { success: false, error: 'La fecha es requerida.' };

    if (!['instalacion', 'monitoreo'].includes(tipo)) {
      return { success: false, error: 'Tipo inválido.' };
    }

    if (tipo === 'instalacion') {
      if (!servicio) {
        return { success: false, error: 'El servicio es requerido para Inventario Técnico.' };
      }
      if (!(VALID_SERVICIOS as readonly string[]).includes(servicio)) {
        return { success: false, error: 'Servicio inválido. Usa instalacion, correctivo o preventivo.' };
      }
    }

    const fecha = new Date(fechaStr.trim());
    if (isNaN(fecha.getTime())) return { success: false, error: 'Fecha inválida.' };

    const anio = fecha.getUTCFullYear();
    const nextDay = new Date(fecha);
    nextDay.setUTCDate(nextDay.getUTCDate() + 1);

    // Duplicate check: Inventario distingue por servicio; Estado solo por tipo+unidad+fecha
    const duplicateWhere =
      tipo === 'instalacion' && servicio
        ? { tipo, unidad, servicio, fecha: { gte: fecha, lt: nextDay } }
        : { tipo, unidad, fecha: { gte: fecha, lt: nextDay } };

    const existing = await prisma.validationRecord.findFirst({
      where: duplicateWhere,
      select: { id: true },
    });

    if (existing) {
      const label = tipo === 'instalacion' ? 'inventario técnico' : 'estado operativo';
      const extra = tipo === 'instalacion' && servicio ? ` (${servicio})` : '';
      return {
        success: false,
        error: `Ya existe un registro de ${label}${extra} para "${unidad}" en esa fecha.`,
      };
    }

    if (tipo === 'instalacion') {
      // Validate: at least one equipment item with quantity > 0
      const inventoryEntries = Object.entries(items)
        .map(([equipo, raw]) => ({ equipo, cantidad: Math.max(0, Math.floor(Number(raw) || 0)) }))
        .filter((e) => e.cantidad > 0);

      if (inventoryEntries.length === 0) {
        return { success: false, error: 'Registra al menos una pieza de equipo con cantidad mayor a 0.' };
      }

      const record = await prisma.validationRecord.create({
        data: {
          tipo,
          unidad,
          fecha,
          anio,
          servicio,
          tecnico,
          ticket,
          ot,
          region,
          inventoryItems: { create: inventoryEntries },
        },
      });

      revalidatePath('/validacion');
      return { success: true, id: record.id };
    }

    // Estado Operativo: boolean checklist
    const record = await prisma.validationRecord.create({
      data: {
        tipo,
        unidad,
        fecha,
        anio,
        servicio,
        tecnico,
        ticket,
        ot,
        region,
        items: {
          create: (CHECKLIST_MONITOREO as readonly string[]).map((campo) => ({
            campo,
            valor: items[campo] === true,
          })),
        },
      },
    });

    revalidatePath('/validacion');
    return { success: true, id: record.id };
  } catch (err) {
    console.error('[createValidationRecord]', err);
    return { success: false, error: 'Error interno al guardar. Intenta de nuevo.' };
  }
}
