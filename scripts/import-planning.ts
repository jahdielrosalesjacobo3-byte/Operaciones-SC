import * as fs from "fs";
import * as path from "path";
import * as xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const PRISMA = new PrismaClient();

// Columnas esperadas en la hoja "planeacion" del Excel:
// ODT | Actividad | CEDIS | Ciudad | Estado | Semana | Fecha planeada |
// Responsable | Apoyo | Vehículo | Materiales | Documentos | Estatus | Observaciones

const DATA_FILES: { label: string; filePath: string }[] = [
  {
    label: "Planeacion",
    filePath: path.join(__dirname, "..", "data/raw", "Planeacion.xlsx"),
  },
];

const VALID_STATUSES = new Set([
  "PENDIENTE",
  "EN_PLANEACION",
  "PLANEADO",
  "LISTO_PARA_EJECUTAR",
  "BLOQUEADO",
]);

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

function normalizeStatus(raw: unknown): string {
  if (!raw) return "PENDIENTE";
  const upper = String(raw).trim().toUpperCase().replace(/\s+/g, "_");
  return VALID_STATUSES.has(upper) ? upper : "PENDIENTE";
}

function str(value: unknown): string | undefined {
  if (value == null) return undefined;
  const s = String(value).trim();
  return s === "" ? undefined : s;
}

interface RowStats {
  label: string;
  rowsRead: number;
  inserted: number;
  updated: number;
  skipped: number;
}

async function main() {
  const allStats: RowStats[] = [];

  for (const file of DATA_FILES) {
    if (!fs.existsSync(file.filePath)) {
      console.log(`[!] Archivo no encontrado: ${file.filePath}`);
      console.log(`    Coloca el archivo Excel en data/raw/ con el nombre Planeacion.xlsx`);
      continue;
    }

    const wb = xlsx.readFile(file.filePath);
    const sheetName = wb.SheetNames.find(
      (n) => n.toLowerCase() === "planeacion"
    ) ?? wb.SheetNames[0];

    const ws = wb.Sheets[sheetName];
    if (!ws) {
      console.log(`[!] No se encontró hoja válida en ${file.label}`);
      continue;
    }

    console.log(`\n[+] Leyendo hoja "${sheetName}" de ${file.label}`);

    const allRows: unknown[][] = xlsx.utils.sheet_to_json(ws, {
      header: 1,
      defval: "",
    });
    const dataRows = allRows.slice(1); // omitir encabezado

    let inserted = 0;
    let updated = 0;
    let skipped = 0;

    for (let i = 0; i < dataRows.length; i++) {
      const row = dataRows[i];

      // Mapeo por posición de columna (0-indexed):
      // 0: ODT, 1: Actividad, 2: CEDIS, 3: Ciudad, 4: Estado,
      // 5: Semana, 6: Fecha planeada, 7: Responsable, 8: Apoyo,
      // 9: Vehículo, 10: Materiales, 11: Documentos, 12: Estatus, 13: Observaciones
      const numOds = str(row[0]);
      const actividad = str(row[1]);
      const cedis = str(row[2]);
      const ciudad = str(row[3]);
      const estado = str(row[4]);
      const semana = str(row[5]);
      const fechaPlaneada = parseExcelDate(row[6]);
      const responsable = str(row[7]);
      const apoyo = str(row[8]);
      const vehiculo = str(row[9]);
      const materiales = str(row[10]);
      const documentos = str(row[11]);
      const status = normalizeStatus(row[12]);
      const observaciones = str(row[13]);

      // Fila completamente vacía: saltar
      if (!numOds && !actividad && !cedis) {
        skipped++;
        continue;
      }

      const data = {
        actividad,
        cedis,
        ciudad,
        estado,
        semana,
        fechaPlaneada: fechaPlaneada ?? null,
        responsable,
        apoyo,
        vehiculo,
        materiales,
        documentos,
        status,
        observaciones,
        hojaOrigen: sheetName,
      };

      if (numOds) {
        // Upsert por numOds cuando existe
        const existing = await PRISMA.planning.findFirst({ where: { numOds } });
        if (existing) {
          await PRISMA.planning.update({ where: { id: existing.id }, data });
          updated++;
        } else {
          await PRISMA.planning.create({ data: { ...data, numOds } });
          inserted++;
        }
      } else {
        // Sin ODT: insert simple
        await PRISMA.planning.create({ data });
        inserted++;
      }
    }

    allStats.push({ label: file.label, rowsRead: dataRows.length, inserted, updated, skipped });

    console.log(`  Filas leídas:   ${dataRows.length}`);
    console.log(`  Insertadas:     ${inserted}`);
    console.log(`  Actualizadas:   ${updated}`);
    console.log(`  Saltadas:       ${skipped}`);
  }

  const total = await PRISMA.planning.count();
  console.log(`\n=== REPORTE FINAL ===`);
  console.log(`  Planning total en BD: ${total}`);
  allStats.forEach((s) => {
    console.log(`  [${s.label}] leídas=${s.rowsRead} insertadas=${s.inserted} actualizadas=${s.updated} saltadas=${s.skipped}`);
  });

  await PRISMA.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
