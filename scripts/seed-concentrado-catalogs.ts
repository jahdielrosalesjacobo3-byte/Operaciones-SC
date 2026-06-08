import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  const serviceRates = [
    { name: 'Mantenimiento Correctivo', price: 600 },
    { name: 'Mantenimiento Preventivo', price: 0 },
    { name: 'Instalación', price: 14825 },
    { name: 'Reinstalación', price: 14825 },
    { name: 'Instalación 5ta Cámara', price: 4600 },
    { name: 'Demo', price: 0 },
    { name: 'Desinstalación', price: 0 },
  ];

  for (const sr of serviceRates) {
    await prisma.serviceRate.upsert({
      where: { name: sr.name },
      update: { price: sr.price },
      create: { name: sr.name, price: sr.price },
    });
  }
  console.log(`ServiceRate: ${serviceRates.length} registros`);

  const equipmentRates = [
    { name: 'CAMARA 1080', price: 2165 },
    { name: 'RELEVADOR', price: 310 },
    { name: 'OVERHEAD', price: 385 },
    { name: 'CABLE VIDEO', price: 215 },
    { name: 'AMPLIFICADOR', price: 808 },
    { name: 'DVR', price: 15385 },
    { name: 'ADAS', price: 1646 },
    { name: 'DMS', price: 3715 },
    { name: 'GPS', price: 550 },
    { name: 'GPRS', price: 358 },
    { name: 'TX', price: 40 },
    { name: 'SAT', price: 8107.2 },
    { name: 'ARNES SAT', price: 2702 },
    { name: 'SIDS', price: 2752 },
    { name: 'ARNES SIDS', price: 648 },
    { name: 'MICROFONO MOVIL', price: 282 },
  ];

  for (const er of equipmentRates) {
    await prisma.equipmentRate.upsert({
      where: { name: er.name },
      update: { price: er.price },
      create: { name: er.name, price: er.price },
    });
  }
  console.log(`EquipmentRate: ${equipmentRates.length} registros`);

  const cedisRates = [
    { cedisName: 'Acapulco', viaticos: 3600 },
    { cedisName: 'Aguascalientes', viaticos: 4900 },
    { cedisName: 'Atlacomulco', viaticos: 3600 },
    { cedisName: 'Celaya', viaticos: 2500 },
    { cedisName: 'Ixtapaluca', viaticos: 500 },
    { cedisName: 'Los Reyes', viaticos: 500 },
    { cedisName: 'Metepec', viaticos: 1200 },
    { cedisName: 'Morelia', viaticos: 2800 },
    { cedisName: 'Puebla', viaticos: 1200 },
    { cedisName: 'Queretaro', viaticos: 2500 },
    { cedisName: 'Tehuacan', viaticos: 3750 },
    { cedisName: 'Tepozpark', viaticos: 500 },
    { cedisName: 'Tlahuac', viaticos: 600 },
    { cedisName: 'Tultipark', viaticos: 500 },
    { cedisName: 'Vallejo', viaticos: 500 },
    { cedisName: 'Veracruz', viaticos: 3200 },
    { cedisName: 'Yautepec', viaticos: 1900 },
    { cedisName: 'Coacalco', viaticos: 500 },
    { cedisName: 'San Luis Potosi', viaticos: 0 },
  ];

  for (const cr of cedisRates) {
    await prisma.cedisRate.upsert({
      where: { cedisName: cr.cedisName },
      update: { viaticos: cr.viaticos },
      create: { cedisName: cr.cedisName, viaticos: cr.viaticos },
    });
  }
  console.log(`CedisRate: ${cedisRates.length} registros`);

  console.log('Seed completado.');
}

main()
  .catch((e) => { console.error(e); process.exit(1); })
  .finally(() => prisma.$disconnect());
