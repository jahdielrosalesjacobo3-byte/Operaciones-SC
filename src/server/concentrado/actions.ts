'use server';

import { prisma } from '@/server/prisma/client';
import { revalidatePath } from 'next/cache';
import { normalizeText, normalizeOds, normalizeStatus, calcSubtotal } from './normalize';

async function recalcOdtTotals(odtId: number) {
  const lines = await prisma.odtConcentrateLine.findMany({ where: { odtId } });
  const viaticos     = lines.reduce((s, l) => s + l.viaticos, 0);
  const servicioTotal = lines.reduce((s, l) => s + l.servicioTotal, 0);
  const equipoTotal  = lines.reduce((s, l) => s + l.equipoTotal, 0);
  const subtotal     = calcSubtotal(viaticos, servicioTotal, equipoTotal);
  await prisma.odtConcentrate.update({
    where: { id: odtId },
    data: { viaticos, servicioTotal, equipoTotal, subtotal },
  });
}

async function recalcLineTotals(lineId: number) {
  const equips = await prisma.odtEquipmentLine.findMany({ where: { lineId } });
  const equipoTotal = equips.reduce((s, e) => s + e.total, 0);
  const line = await prisma.odtConcentrateLine.findUnique({ where: { id: lineId } });
  if (!line) return;
  const subtotal = calcSubtotal(line.viaticos, line.servicioTotal, equipoTotal);
  await prisma.odtConcentrateLine.update({
    where: { id: lineId },
    data: { equipoTotal, subtotal },
  });
  await recalcOdtTotals(line.odtId);
}

export async function createOdtConcentrate(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
  const raw = (formData.get('numOds') as string | null)?.trim();
  if (!raw) return { error: 'Num ODS es requerido' };
  const numOds = normalizeOds(raw);

  const existing = await prisma.odtConcentrate.findUnique({ where: { numOds } });
  if (existing) return { error: `La ODS "${numOds}" ya existe` };

  const fechaStr = (formData.get('fecha') as string | null)?.trim();
  const fecha = fechaStr ? new Date(fechaStr) : null;

  await prisma.odtConcentrate.create({
    data: {
      numOds,
      ticket:        normalizeText(formData.get('ticket') as string),
      fecha,
      cedisNombre:   normalizeText(formData.get('cedisNombre') as string),
      estatus:       normalizeStatus(formData.get('estatus') as string),
      observaciones: normalizeText(formData.get('observaciones') as string),
    },
  });
  revalidatePath('/concentrado');
  return { ok: true };
}

export async function createOdtConcentrateLine(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
  const odtId = parseInt(formData.get('odtId') as string, 10);
  if (isNaN(odtId)) return { error: 'ODS inválida' };

  const servicioNombre = normalizeText(formData.get('servicioNombre') as string);
  const cedisNombre    = normalizeText(formData.get('cedisNombre') as string);
  const fechaStr       = (formData.get('fecha') as string | null)?.trim();
  const fecha          = fechaStr ? new Date(fechaStr) : null;

  let servicioTotal = 0;
  if (servicioNombre) {
    const svc = await prisma.serviceRate.findFirst({ where: { name: servicioNombre, active: true } });
    if (svc) servicioTotal = svc.price;
  }

  let viaticos = 0;
  if (cedisNombre) {
    const cr = await prisma.cedisRate.findFirst({ where: { cedisName: cedisNombre, active: true } });
    if (cr) viaticos = cr.viaticos;
  }

  const subtotal = calcSubtotal(viaticos, servicioTotal, 0);

  await prisma.odtConcentrateLine.create({
    data: {
      odtId,
      ticket:        normalizeText(formData.get('ticket') as string),
      fecha,
      servicioNombre,
      cedisNombre,
      placa:         normalizeText(formData.get('placa') as string),
      estatus:       normalizeStatus(formData.get('estatus') as string),
      observaciones: normalizeText(formData.get('observaciones') as string),
      viaticos,
      servicioTotal,
      equipoTotal:   0,
      subtotal,
    },
  });

  await recalcOdtTotals(odtId);
  revalidatePath('/concentrado');
  return { ok: true };
}

export async function addEquipmentLine(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
  const lineId = parseInt(formData.get('lineId') as string, 10);
  if (isNaN(lineId)) return { error: 'Línea inválida' };

  const equipmentName = normalizeText(formData.get('equipmentName') as string);
  if (!equipmentName) return { error: 'Nombre de equipo requerido' };

  const quantity = parseFloat((formData.get('quantity') as string) ?? '0') || 0;

  let unitPrice = 0;
  const rate = await prisma.equipmentRate.findFirst({ where: { name: equipmentName, active: true } });
  if (rate) unitPrice = rate.price;

  const total = quantity * unitPrice;

  await prisma.odtEquipmentLine.create({
    data: { lineId, equipmentName, quantity, unitPrice, total },
  });

  await recalcLineTotals(lineId);
  revalidatePath('/concentrado');
  return { ok: true };
}

export async function createOdtConcentrateFull(formData: FormData): Promise<{ ok?: boolean; error?: string }> {
  const raw = (formData.get('numOds') as string | null)?.trim();
  if (!raw) return { error: 'Num ODS es requerido' };
  const numOds = normalizeOds(raw);

  const existing = await prisma.odtConcentrate.findUnique({ where: { numOds } });
  if (existing) return { error: `La ODS "${numOds}" ya existe` };

  const fechaStr      = (formData.get('fecha') as string | null)?.trim();
  const fecha         = fechaStr ? new Date(fechaStr) : null;
  const cedisNombre   = normalizeText(formData.get('cedisNombre') as string);
  const servicioNombre = normalizeText(formData.get('servicioNombre') as string);
  const placa         = normalizeText(formData.get('placa') as string);
  const estatus       = normalizeStatus(formData.get('estatus') as string);
  const ticket        = normalizeText(formData.get('ticket') as string);
  const observaciones = normalizeText(formData.get('observaciones') as string);

  let servicioTotal = 0;
  if (servicioNombre) {
    const svc = await prisma.serviceRate.findFirst({ where: { name: servicioNombre, active: true } });
    if (svc) servicioTotal = svc.price;
  }

  let viaticos = 0;
  if (cedisNombre) {
    const cr = await prisma.cedisRate.findFirst({ where: { cedisName: cedisNombre, active: true } });
    if (cr) viaticos = cr.viaticos;
  }

  type EquipItem = { equipmentName: string; quantity: number };
  let equipItems: EquipItem[] = [];
  try {
    const raw2 = formData.get('equipmentItems') as string | null;
    if (raw2) equipItems = JSON.parse(raw2);
  } catch { /* malformed JSON, ignore */ }

  const allRates = await prisma.equipmentRate.findMany({ where: { active: true } });
  const rateMap = new Map(allRates.map((r) => [r.name, r.price]));

  const equipRows = equipItems.map((item) => ({
    equipmentName: item.equipmentName,
    quantity:      item.quantity,
    unitPrice:     rateMap.get(item.equipmentName) ?? 0,
    total:         item.quantity * (rateMap.get(item.equipmentName) ?? 0),
  }));

  const equipoTotal  = equipRows.reduce((s, r) => s + r.total, 0);
  const lineSubtotal = calcSubtotal(viaticos, servicioTotal, equipoTotal);

  await prisma.$transaction(async (tx) => {
    const odt = await tx.odtConcentrate.create({
      data: {
        numOds, ticket, fecha, cedisNombre, estatus, observaciones,
        viaticos, servicioTotal, equipoTotal, subtotal: lineSubtotal,
      },
    });

    const line = await tx.odtConcentrateLine.create({
      data: {
        odtId: odt.id,
        ticket, fecha, servicioNombre, cedisNombre, placa, estatus, observaciones,
        viaticos, servicioTotal, equipoTotal, subtotal: lineSubtotal,
      },
    });

    if (equipRows.length > 0) {
      await tx.odtEquipmentLine.createMany({
        data: equipRows.map((r) => ({ ...r, lineId: line.id })),
      });
    }
  });

  revalidatePath('/concentrado');
  return { ok: true };
}

export async function updateConcentradoFactura(formData: FormData): Promise<void> {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;

  const factura = normalizeText(formData.get('factura') as string);
  const facturado = (formData.get('facturado') as string) === 'true';
  const fechaFacturaStr = (formData.get('fechaFactura') as string | null)?.trim();
  const fechaFactura = fechaFacturaStr ? new Date(fechaFacturaStr) : null;

  await prisma.odtConcentrate.update({
    where: { id },
    data: { factura, facturado, fechaFactura },
  });
  revalidatePath('/concentrado');
}

export async function deleteConcentradoRow(formData: FormData): Promise<void> {
  const id = parseInt(formData.get('id') as string, 10);
  if (isNaN(id)) return;
  await prisma.odtConcentrate.delete({ where: { id } });
  revalidatePath('/concentrado');
}
