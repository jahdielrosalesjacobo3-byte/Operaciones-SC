import * as fs from "fs";
import * as path from "path";
import { PrismaClient } from "@prisma/client";

const xlsx = require("xlsx");

const PRISMA = new PrismaClient();

const DATA_FILES = [
  path.join(process.cwd(), "data", "Instalaciones_2025_estandarizado.xlsx"),
  path.join(process.cwd(), "data", "Instalaciones_2026_estandarizado.xlsx"),
];

type ExcelRecord = {
  file: string;
  sheet: string;
  rowNumber: number;
  numOdt: string;
  fechaOperativaRaw: unknown;
  fechaOperativaInvalid: boolean;
  isEmpty: boolean;
};

type EmptyRow = {
  file: string;
  sheet: string;
  rowNumber: number;
};

type InvalidDateRow = {
  file: string;
  sheet: string;
  rowNumber: number;
  numOdt: string;
  value: unknown;
  reason: string;
};

function normalizeHeader(value: unknown): string {
  return String(value ?? "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9]/g, "");
}

function normalizeNumOdt(value: unknown): string {
  if (value == null) return "";
  if (typeof value === "number") return String(Math.round(value)).trim();
  return String(value).trim();
}

function rowIsEmpty(row: unknown[]): boolean {
  return row.every((cell) => String(cell ?? "").trim() === "");
}

function findHeaderIndex(rows: unknown[][]): number {
  const maxRows = Math.min(rows.length, 15);

  for (let i = 0; i < maxRows; i++) {
    const normalized = rows[i].map(normalizeHeader);
    if (normalized.includes("numodt") || normalized.includes("odt")) {
      return i;
    }
  }

  for (let i = 0; i < maxRows; i++) {
    const normalized = rows[i].map(normalizeHeader);
    if (normalized.includes("anio") && normalized.includes("mes")) {
      return i;
    }
  }

  return 2;
}

function findColumn(headers: unknown[], candidates: string[]): number {
  const normalizedHeaders = headers.map(normalizeHeader);
  for (const candidate of candidates) {
    const index = normalizedHeaders.indexOf(candidate);
    if (index >= 0) return index;
  }
  return -1;
}

function validateFechaOperativa(value: unknown): { invalid: boolean; reason: string } {
  if (value == null || String(value).trim() === "") {
    return { invalid: true, reason: "fechaOperativa vacia" };
  }

  if (value instanceof Date) {
    return Number.isNaN(value.getTime())
      ? { invalid: true, reason: "fechaOperativa Date invalida" }
      : { invalid: false, reason: "" };
  }

  if (typeof value === "number") {
    const date = new Date((value - 25569) * 86400 * 1000);
    return Number.isNaN(date.getTime())
      ? { invalid: true, reason: "fechaOperativa serial Excel invalido" }
      : { invalid: false, reason: "" };
  }

  if (typeof value === "string") {
    const parsed = new Date(value);
    return Number.isNaN(parsed.getTime())
      ? { invalid: true, reason: "fechaOperativa texto invalido" }
      : { invalid: false, reason: "" };
  }

  return { invalid: true, reason: `fechaOperativa tipo invalido: ${typeof value}` };
}

async function main() {
  const excelRecords: ExcelRecord[] = [];
  const emptyRows: EmptyRow[] = [];
  const invalidDateRows: InvalidDateRow[] = [];
  const excelCounts = new Map<string, number>();

  for (const dataFile of DATA_FILES) {
    const absolutePath = path.resolve(dataFile);

    if (!fs.existsSync(absolutePath)) {
      console.log(`\nArchivo no encontrado: ${absolutePath}`);
      continue;
    }

    const workbook = xlsx.readFile(absolutePath, { cellDates: true });
    console.log(`\nArchivo: ${absolutePath}`);
    console.log(`Sheets: ${workbook.SheetNames.join(", ")}`);

    for (const sheetName of workbook.SheetNames) {
      const worksheet = workbook.Sheets[sheetName];
      const range = worksheet["!ref"] ? xlsx.utils.decode_range(worksheet["!ref"]) : null;
      const physicalRows = range ? range.e.r - range.s.r + 1 : 0;
      const rows = xlsx.utils.sheet_to_json(worksheet, { header: 1, defval: "" }) as unknown[][];
      const headerIndex = findHeaderIndex(rows);
      const headers = rows[headerIndex] ?? [];
      const numOdtColumn = findColumn(headers, ["numodt", "odt"]);
      const fechaOperativaColumn = findColumn(headers, [
        "fechaoperativa",
        "fecha",
        "periodo",
      ]);

      console.log(`Sheet: ${sheetName}`);
      console.log(`Total fisico de filas: ${physicalRows}`);
      console.log(`Headers detectados: ${headers.map((h: unknown) => String(h ?? "").trim()).join(" | ")}`);

      if (numOdtColumn < 0) {
        continue;
      }

      for (let rowIndex = headerIndex + 1; rowIndex < rows.length; rowIndex++) {
        const row = rows[rowIndex] ?? [];
        const isEmpty = rowIsEmpty(row);
        const rowNumber = rowIndex + 1;

        if (isEmpty) {
          emptyRows.push({ file: path.basename(dataFile), sheet: sheetName, rowNumber });
          continue;
        }

        const numOdt = numOdtColumn >= 0 ? normalizeNumOdt(row[numOdtColumn]) : "";
        const fechaOperativaRaw = fechaOperativaColumn >= 0 ? row[fechaOperativaColumn] : "";
        const validation = validateFechaOperativa(fechaOperativaRaw);

        if (validation.invalid) {
          invalidDateRows.push({
            file: path.basename(dataFile),
            sheet: sheetName,
            rowNumber,
            numOdt,
            value: fechaOperativaRaw,
            reason: validation.reason,
          });
        }

        if (!numOdt) continue;

        excelRecords.push({
          file: path.basename(dataFile),
          sheet: sheetName,
          rowNumber,
          numOdt,
          fechaOperativaRaw,
          fechaOperativaInvalid: validation.invalid,
          isEmpty,
        });

        excelCounts.set(numOdt, (excelCounts.get(numOdt) ?? 0) + 1);
      }
    }
  }

  const dbRows = await (PRISMA as any).installation.findMany({
    select: { numOdt: true },
  });
  const dbNumOdts = new Set<string>(
    dbRows.map((row: { numOdt: unknown }) => normalizeNumOdt(row.numOdt)).filter(Boolean),
  );

  const duplicateNumOdts = [...excelCounts.entries()]
    .filter(([, count]) => count > 1)
    .map(([numOdt, count]) => ({ numOdt, count }));

  const missing = [...new Set(excelRecords.map((record) => record.numOdt))]
    .filter((numOdt) => !dbNumOdts.has(numOdt))
    .map((numOdt) => {
      const records = excelRecords.filter((record) => record.numOdt === numOdt);
      const invalidDate = invalidDateRows.find((row) => row.numOdt === numOdt);
      const duplicate = duplicateNumOdts.find((item) => item.numOdt === numOdt);
      const reasons = [];

      if (invalidDate) reasons.push(invalidDate.reason);
      if (duplicate) reasons.push(`numOdt duplicado en Excel (${duplicate.count} veces)`);
      if (records.some((record) => record.rowNumber <= 3)) {
        reasons.push("omitido por el importador actual: import-installations.ts usa allRows.slice(3) y descarta las filas fisicas 1, 2 y 3");
      }
      if (reasons.length === 0) reasons.push("numOdt existe en Excel pero no existe en Prisma Installation");

      return {
        numOdt,
        locations: records.map((record) => `${record.file}:${record.sheet}:fila ${record.rowNumber}`),
        reason: reasons.join("; "),
      };
    });

  console.log("\n=== Comparacion ===");
  console.log(`numOdt en Excel: ${excelCounts.size}`);
  console.log(`numOdt en DB: ${dbNumOdts.size}`);
  console.log(`numOdt en Excel pero no en DB: ${missing.length}`);
  console.log(`numOdt duplicados: ${duplicateNumOdts.length}`);
  console.log(`Filas vacias: ${emptyRows.length}`);
  console.log(`Filas con fechaOperativa invalida: ${invalidDateRows.length}`);

  console.log("\n=== numOdt en Excel pero no en DB ===");
  for (const item of missing) {
    console.log(`${item.numOdt} | ${item.locations.join(", ")} | ${item.reason}`);
  }

  console.log("\n=== numOdt duplicados ===");
  for (const item of duplicateNumOdts) {
    console.log(`${item.numOdt} | ${item.count}`);
  }

  console.log("\n=== Filas vacias ===");
  for (const row of emptyRows) {
    console.log(`${row.file}:${row.sheet}:fila ${row.rowNumber}`);
  }

  console.log("\n=== Filas con fechaOperativa invalida ===");
  for (const row of invalidDateRows) {
    console.log(`${row.file}:${row.sheet}:fila ${row.rowNumber} | numOdt=${row.numOdt || "(vacio)"} | ${row.reason} | valor=${String(row.value ?? "")}`);
  }

  await PRISMA.$disconnect();
}

main().catch(async (error) => {
  console.error(error);
  await PRISMA.$disconnect();
  process.exit(1);
});
