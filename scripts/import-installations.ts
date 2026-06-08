import * as fs from "fs";
import * as path from "path";
import * as xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const PRISMA = new PrismaClient();

const DATA_FILES: { label: string; filePath: string }[] = [
  { label: "2025", filePath: path.join(__dirname, "..", "data/raw", "Instalaciones_2025_estandarizado.xlsx") },
  { label: "2026", filePath: path.join(__dirname, "..", "data/raw", "Instalaciones_2026_estandarizado.xlsx") },
];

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
  const names = ["", "enero", "febrero", "marzo", "abril", "mayo", "junio", "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre"];
  return names[mes];
}

function parsePeriodoExcel(periodoRaw: unknown): string | undefined {
  if (periodoRaw == null || typeof periodoRaw !== "number") return undefined;
  const excelDate = new Date((periodoRaw - 25569) * 86400 * 1000);
  const y = excelDate.getUTCFullYear();
  const m = String(excelDate.getUTCMonth() + 1).padStart(2, "0");
  return `${y}-${m}`;
}

function parseExcelDate(value: unknown): Date | undefined {
  if (value instanceof Date) {
    return Number.isNaN(value.getTime()) ? undefined : value;
  }
  if (typeof value === "number") {
    const date = new Date((value - 25569) * 86400 * 1000);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  if (typeof value === "string" && value.trim() !== "") {
    const date = new Date(value);
    return Number.isNaN(date.getTime()) ? undefined : date;
  }
  return undefined;
}

interface RowStats {
  label: string;
  rowsRead: number;
  invalid: number;
  inserted: number;
  duplicates: number;
  missingNumOdt: number;
}

async function main() {
  const allStats: RowStats[] = [];

  for (const file of DATA_FILES) {
    if (!fs.existsSync(file.filePath)) {
      console.log(`[!] File not found (duplicates): ${file.filePath}`);
      continue;
    }

    const wb = xlsx.readFile(file.filePath);
    const ws = wb.Sheets["instalaciones"];
    if (!ws) {
      console.log(`[!] Sheet "instalaciones" not found in ${file.label}`);
      continue;
    }

    const allRows: any[][] = xlsx.utils.sheet_to_json(ws, { header: 1, defval: "" });
    const dataRows = allRows.slice(1);

    let rowsRead = dataRows.length;
    let invalid = 0;
    let inserted = 0;
    let duplicates = 0;
    let missingNumOdt = 0;

    for (const row of dataRows) {
      const anio = row[0] as number | undefined;
      const mesNum = row[1] as number | undefined;
      const tipoRaw = row[2];
      const periodoRaw = row[3];
      const ticket = row[4] as number | undefined;
      const numOdtRaw = row[5];
      const actividad = row[6] as string | undefined;
      const cedis = row[7] as string | undefined;
      const placa = row[8] as string | undefined;
      const factura = row[9] as string | undefined;
      const hojaOrigen = row[10] as string | undefined;
      const fecha = parseExcelDate(row[11]);

      if (numOdtRaw == null || typeof numOdtRaw !== "number") {
        invalid++;
        missingNumOdt++;
        const rowNum = dataRows.indexOf(row) + 1;
        const partialInfo = {
          row: dataRows.indexOf(row),
          ticket: row[4],
          actividad: row[6],
          cedis: row[7],
        };
        console.log(`  [WARNING] Row ${rowNum} in ${file.label}: missing numOdt — ${JSON.stringify(partialInfo)}`);
        continue;
      }
      const numOdt = String(Math.round(numOdtRaw)).trim();

      if (anio == null || mesNum == null) {
        invalid++;
        continue;
      }

      if (!fecha) {
        invalid++;
        continue;
      }

      const mesNorm = normalizeMes(undefined, Number(mesNum));
      if (!mesNorm) {
        invalid++;
        continue;
      }

      const periodo = parsePeriodoExcel(periodoRaw);
      const ticketStr = ticket ? String(Math.round(ticket)).trim() : "";

      const data = {
        anio: Number(anio),
        mes: mesNorm,
        mesNombre: getMesNombre(mesNorm),
        periodo: periodo ?? undefined,
        ticket: ticketStr,
        fecha,
        tipo: (tipoRaw && String(tipoRaw).trim() && String(tipoRaw).trim() !== "") ? String(tipoRaw).trim() : undefined,
        actividad: String(actividad ?? "").trim(),
        cedis: String(cedis ?? "").trim(),
        placa: String(placa ?? "").trim(),
        factura: (factura && String(factura).trim() && String(factura).trim() !== "") ? String(factura).trim() : undefined,
        hojaOrigen: (hojaOrigen && String(hojaOrigen).trim() && String(hojaOrigen).trim() !== "") ? String(hojaOrigen).trim() : undefined,
      };

      const result = await PRISMA.installation.upsert({
        where: { numOdt },
        update: data,
        create: { ...data, numOdt },
      });

      if (result.createdAt.getTime() === result.updatedAt.getTime()) {
        inserted++;
      } else {
        duplicates++;
      }
    }

    allStats.push({
      label: file.label,
      rowsRead,
      invalid,
      inserted,
      duplicates,
      missingNumOdt,
    });

    console.log(`\n=== Instalaciones ${file.label} ===`);
    console.log(`  Rows read:      ${rowsRead}`);
    console.log(`  Inserted:       ${inserted}`);
    console.log(`  Skipped (exist): ${duplicates}`);
    console.log(`  Invalid:        ${invalid}`);
    console.log(`  Missing numOdt: ${missingNumOdt}\n`);
  }

  const finalInstallation = await PRISMA.installation.count();
  const finalMaintenance = await PRISMA.maintenance.count();
  const totalInserted = allStats.reduce((a, s) => a + s.inserted, 0);
  const totalSkipped = allStats.reduce((a, s) => a + s.duplicates, 0);
  const totalInvalidas = allStats.reduce((a, s) => a + s.invalid, 0);

  console.log(`\n=== REPORTE FINAL ===`);
  console.log(`  Maintenance total:       ${finalMaintenance}`);
  console.log(`  Installation total:      ${finalInstallation}`);
  console.log(`  Nuevas instaladas:       ${totalInserted}`);
  console.log(`  Saltadas (ya existen):   ${totalSkipped}`);
  console.log(`  Inválidas:               ${totalInvalidas}\n`);

  await PRISMA.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
