import * as fs from "fs";
import * as path from "path";
import * as xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const PRISMA = new PrismaClient();

async function main() {
  const dataDir = path.join(__dirname, "..", "data/raw");
  const files = fs
    .readdirSync(dataDir)
    .filter((f) => f.endsWith(".xlsx"))
    .sort();

  if (files.length === 0) {
    console.log("[!] No .xlsx found in data/raw/");
    return;
  }

  console.log(`\nFound ${files.length} file(s) in data/raw/\n`);

  for (const file of files) {
    const filePath = path.join(dataDir, file);
    const wb = xlsx.readFile(filePath);
    const ws = wb.Sheets[wb.SheetNames[0]];
    const rows = xlsx.utils.sheet_to_json<Record<string, unknown>>(ws);

    console.log(`\n=== ${file} (${rows.length} rows) ===`);

    let inserted = 0;
    let skipped = 0;
    const seen = new Set<string>();

    for (const row of rows) {
      const numOdt = row.numOdt;
      const fechaRaw = row.fecha;
      const anio = row.anio;

      if (numOdt == null || fechaRaw == null || anio == null) {
        skipped++;
        continue;
      }

      const fecha = toDate(fechaRaw);
      if (!fecha || Number.isNaN(fecha.getTime())) {
        skipped++;
        continue;
      }

      const mes = row.mes as number | undefined;
      const mesNombre = row.mesNombre as string | undefined;
      const mesNorm = normalizeMes(mesNombre, mes);

      const key = `${numOdt}|${fecha.toISOString()}|${row.placa}`;
      if (seen.has(key)) {
        skipped++;
        continue;
      }
      seen.add(key);

      await PRISMA.maintenance.upsert({
        where: { numOdt_fecha_placa: { numOdt: String(numOdt), fecha, placa: String(row.placa ?? "") } },
        create: {
          numOdt: String(numOdt),
          fecha,
          anio: Number(anio),
          mes: mesNorm ?? 0,
          mesNombre: mesNorm ? getMesNombre(mesNorm) : "",
          actividad: String(row.actividad ?? ""),
          cedis: String(row.cedis ?? ""),
          placa: String(row.placa ?? ""),
        },
        update: {},
      });

      inserted++;
    }

    console.log(`  Inserted: ${inserted} | Skipped (empty/dupes): ${skipped}`);
  }

  // Summary
  const summary = await PRISMA.maintenance.groupBy({
    by: ["anio"],
    _count: { _all: true },
    orderBy: { anio: "asc" },
  });

  console.log("\n=== Import Summary ===");
  for (const s of summary) {
    console.log(`  ${s.anio}: ${s._count._all} rows`);
  }
  const total = await PRISMA.maintenance.count();
  console.log(`  TOTAL: ${total} records in database\n`);

  await PRISMA.$disconnect();
}

function toDate(val: unknown): Date | null {
  if (val instanceof Date) {
    return Number.isNaN(val.getTime()) ? null : val;
  }
  if (typeof val === "number") {
    // Excel serial date (days since 1899-12-30)
    return new Date((val - 25569) * 86400 * 1000);
  }
  if (typeof val === "string") {
    const d = new Date(val);
    return Number.isNaN(d.getTime()) ? null : d;
  }
  return null;
}

function normalizeMes(mesNombre: string | undefined, mesNum: number | undefined): number | undefined {
  if (mesNum != null && typeof mesNum === "number" && !Number.isNaN(mesNum)) return Number(mesNum);
  if (!mesNombre) return undefined;
  const map: Record<string, number> = {
    enero: 1, febrero: 2, marzo: 3, abril: 4, mayo: 5, junio: 6,
    julio: 7, agosto: 8, septiembre: 9, octubre: 10, noviembre: 11, diciembre: 12,
  };
  const key = mesNombre.toLowerCase().trim().normalize("NFD").replace(/[̀-ͯ]/g, "");
  return map[key];
}

function getMesNombre(mes: number): string {
  const names = [
    "", "enero", "febrero", "marzo", "abril", "mayo", "junio",
    "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
  ];
  return names[mes];
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
