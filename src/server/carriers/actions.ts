'use server';

// Domain: carriers

import { prisma } from '@/server/prisma/client';
import { revalidatePath } from 'next/cache';

const PROVIDER_ID_TYPE: Record<string, string> = {
  altan: 'MSISDN',
  globalstar: 'ESN',
  multicarrier: 'ID',
  orion: 'ICCID',
};

function s(v: FormDataEntryValue | null): string | null {
  if (typeof v !== 'string') return null;
  const t = v.trim();
  return t === '' ? null : t;
}

export async function saveCarrierUnitAction(
  formData: FormData,
): Promise<{ ok: true } | { ok: false; error: string }> {
  const rawId = s(formData.get('_id'));
  const idUnidad = s(formData.get('idUnidad'));
  if (!idUnidad) return { ok: false, error: 'El ID de unidad es requerido.' };

  const fields = {
    idUnidad,
    cliente: s(formData.get('cliente')),
    region: s(formData.get('region')),
    ot: s(formData.get('ot')),
    placa: s(formData.get('placa')),
    cedisName: s(formData.get('cedisName')),
  };

  if (rawId) {
    const id = parseInt(rawId, 10);
    if (isNaN(id)) return { ok: false, error: 'ID inválido.' };

    const conflict = await prisma.carrierUnit.findFirst({ where: { idUnidad, NOT: { id } } });
    if (conflict) return { ok: false, error: `La unidad "${idUnidad}" ya existe.` };

    await prisma.carrierUnit.update({ where: { id }, data: fields });

    for (const [prov, idType] of Object.entries(PROVIDER_ID_TYPE)) {
      const val = s(formData.get(prov));
      if (val !== null) {
        await prisma.carrierCredential.upsert({
          where: { unitId_provider: { unitId: id, provider: prov } },
          update: { identifierValue: val },
          create: { unitId: id, provider: prov, identifierType: idType, identifierValue: val },
        });
      } else {
        await prisma.carrierCredential.deleteMany({ where: { unitId: id, provider: prov } });
      }
    }
  } else {
    const conflict = await prisma.carrierUnit.findUnique({ where: { idUnidad } });
    if (conflict) return { ok: false, error: `La unidad "${idUnidad}" ya existe.` };

    const credentialsToCreate = Object.entries(PROVIDER_ID_TYPE)
      .map(([prov, idType]) => {
        const val = s(formData.get(prov));
        return val !== null ? { provider: prov, identifierType: idType, identifierValue: val } : null;
      })
      .filter(Boolean) as { provider: string; identifierType: string; identifierValue: string }[];

    await prisma.carrierUnit.create({
      data: { ...fields, credentials: { create: credentialsToCreate } },
    });
  }

  revalidatePath('/carriers');
  return { ok: true };
}

export async function deleteCarrierUnitAction(
  id: number,
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    await prisma.carrierUnit.delete({ where: { id } });
    revalidatePath('/carriers');
    return { ok: true };
  } catch {
    return { ok: false, error: 'No se pudo eliminar la unidad.' };
  }
}
