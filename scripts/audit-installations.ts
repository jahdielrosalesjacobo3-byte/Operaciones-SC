import * as fs from "fs";
import * as path from "path";
import * as xlsx from "xlsx";
import { PrismaClient } from "@prisma/client";

const PRISMA = new PrismaClient();

const FILES = [
  { label: "2025", path: path.join(__dirname, "..", "data/raw", "Instalaciones_2025_estandarizado.xlsx") },
  { label: "2026", path: path.join(__dirname, "..", "data/raw", "Instalaciones_2026_estandarizado.xlsx") },
];

function getMesNombre(n: number): string | undefined {
  const names = ["","Enero","Febrero","Marzo","Abril","Mayo","Junio","Julio","Agosto","Septiembre","Octubre","Noviembre","Diciembre"];
  return n >= 1 && n <= 12 ? names[n] : undefined;
}

async function main() {
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║  AUDITORÍA DE INSTALACIONES — Excel vs DB              ║");
  console.log("╚══════════════════════════════════════════════════════════╝\n");

  // ─── 1. Leer ambos Excel ───
  const excelData: {
    label: string;
    sheets: string[];
    totalRows: number;
    dataRows: number;
    rows: any[][];
    numOdtValues: string[];
    emptyNumOdtRows: number;
    emptyFechaRows: number;
    invalidDates: number;
    first10Rows: any[][];
    duplicateNumOdtInExcel: Map<string, number>;
  }[] = [];

  for (const f of FILES) {
    if (!fs.existsSync(f.path)) {
      console.log(`[!] ${f.label}: archivo no encontrado\n`);
      continue;
    }

    const wb = xlsx.readFile(f.path);
    const sheets = wb.SheetNames;

    // Leer hoja "instalaciones"
    const ws = wb.Sheets["instalaciones"];
    const allRows = ws ? (xlsx.utils.sheet_to_json(ws, { header: 1, defval: "" }) as any[][]) : [];

    // Tomar solo las primeras 10 filas para mostrar el header
    const first10Rows = allRows.slice(0, 10);

    // Data rows = desde fila 4 (índice 3)
    const dataRows = allRows.slice(3);

    // Análisis de numOdt (columna índice 5)
    const numOdtValues: string[] = [];
    let emptyNumOdtRows = 0;
    let emptyFechaRows = 0;
    let invalidDates = 0;
    const duplicateNumOdtInExcel = new Map<string, number>();

    for (const row of dataRows) {
      const numOdtRaw = row[5];
      const mesNum = row[1];
      const anio = row[0];

      // numOdt
      if (numOdtRaw == null || typeof numOdtRaw !== "number") {
        emptyNumOdtRows++;
      } else {
        const numOdt = String(Math.round(numOdtRaw)).trim();
        numOdtValues.push(numOdt);
        duplicateNumOdtInExcel.set(numOdt, (duplicateNumOdtInExcel.get(numOdt) || 0) + 1);
      }

      // Fecha operativa (anio + mes)
      if (anio == null || mesNum == null) {
        emptyFechaRows++;
      } else {
        const mesNorm = getMesNombre(Number(mesNum));
        if (!mesNorm) invalidDates++;
      }
    }

    excelData.push({
      label: f.label,
      sheets,
      totalRows: allRows.length,
      dataRows: dataRows.length,
      rows: allRows,
      numOdtValues,
      emptyNumOdtRows,
      emptyFechaRows,
      invalidDates,
      first10Rows,
      duplicateNumOdtInExcel,
    });

    console.log(`📂 ${f.label}: ${f.path}`);
    console.log(`   Sheets: ${sheets.join(", ")}`);
    console.log(`   Filas totales (incl. headers): ${allRows.length}`);
    console.log(`   Filas de datos (desde fila 4): ${dataRows.length}`);
    console.log(`   numOdt válidos: ${numOdtValues.length}`);
    console.log(`   numOdt vacíos: ${emptyNumOdtRows}`);
    console.log(`   anio/mes vacíos: ${emptyFechaRows}`);
    console.log(`   mes inválido: ${invalidDates}`);

    const dupes = [...duplicateNumOdtInExcel.entries()].filter(([, c]) => c > 1);
    if (dupes.length > 0) {
      console.log(`   ⚠️  numOdt duplicados DENTRO del Excel:`);
      for (const [num, count] of dupes) {
        console.log(`      ${num} → aparece ${count} veces`);
      }
    }

    console.log(`   Primeras filas:\n`);
    for (let i = 0; i < Math.min(first10Rows.length, 8); i++) {
      const r = first10Rows[i];
      console.log(`   [${i}] anio=${r[0]} | mes=${r[1]} | tipo=${r[2]} | periodo=${r[3]} | ticket=${r[4]} | numOdt=${r[5]}`);
    }
    console.log();
  }

  const totalExcelRows = excelData.reduce((a, e) => a + e.dataRows, 0);
  const totalExcelNumOdt = excelData.reduce((a, e) => a + e.numOdtValues.length, 0);

  // ─── 2. Leer DB ───
  const dbInstallations = await PRISMA.installation.findMany({
    select: { numOdt: true },
  });
  const dbCount = dbInstallations.length;

  const dbNumOdtSet = new Set(dbInstallations.map((i) => i.numOdt));

  // ─── 3. Comparar ───
  // numOdt presentes en Excel pero ausentes en DB
  const allExcelNumOdt = new Set<string>();
  for (const e of excelData) {
    for (const n of e.numOdtValues) allExcelNumOdt.add(n);
  }

  const missingFromDb = [...allExcelNumOdt].filter((n) => !dbNumOdtSet.has(n));
  const presentInDb = [...dbNumOdtSet].filter((n) => allExcelNumOdt.has(n));

  // ─── 4. Reporte ───
  console.log("╔══════════════════════════════════════════════════════════╗");
  console.log("║  REPORTE FINAL                                          ║");
  console.log("╚══════════════════════════════════════════════════════════╝\n");

  console.log(`📊 FILAS EN EXCEL:`);
  for (const e of excelData) {
    console.log(`   ${e.label}: ${e.dataRows} filas de datos (${e.totalRows} totales)`);
  }
  console.log(`   TOTAL Excel: ${totalExcelRows} filas`);
  console.log(`   TOTAL numOdt válidos en Excel: ${totalExcelNumOdt}`);

  console.log(`\n📊 FILAS EN DB:`);
  console.log(`   Total instalaciones: ${dbCount}`);
  console.log(`   numOdt en DB: ${dbNumOdtSet.size}`);

  console.log(`\n📊 COMPARACIÓN:`);
  console.log(`   numOdt en Excel que SÍ están en DB: ${presentInDb.length}`);
  console.log(`   numOdt en Excel que NO están en DB: ${missingFromDb.length}`);

  if (missingFromDb.length > 0) {
    console.log(`\n⚠️  numOdt presentes en Excel pero AUSENTES en DB:`);
    for (const n of missingFromDb) {
      // Buscar en cuál archivo aparece
      const fileNames = excelData.filter((e) => e.numOdtValues.includes(n));
      const sources = fileNames.map((f) => f.label).join(", ");
      const countInExcel = fileNames.reduce((a, f) => a + f.numOdtValues.filter((x) => x === n).length, 0);
      console.log(`   ${n} (en ${sources}, aparece ${countInExcel} vez/veces en Excel)`);
    }
  }

  console.log(`\n📊 Duplicados numOdt DENTRO de Excel:`);
  let totalDupeRows = 0;
  for (const e of excelData) {
    const dupes = [...e.duplicateNumOdtInExcel.entries()].filter(([, c]) => c > 1);
    if (dupes.length > 0) {
      console.log(`   ${e.label}:`);
      for (const [num, count] of dupes) {
        const extraRows = count - 1;
        totalDupeRows += extraRows;
        console.log(`      ${num} → ${count} veces (extra: ${extraRows})`);
      }
    } else {
      console.log(`   ${e.label}: ningún duplicado interno`);
    }
  }
  console.log(`   TOTAL filas extras por duplicado interno: ${totalDupeRows}`);

  console.log(`\n📊 RESUMEN:`);
  console.log(`   Total filas Excel:              ${totalExcelRows}`);
  console.log(`   numOdt válidos únicos en Excel: ${allExcelNumOdt.size}`);
  console.log(`   Ausentes en DB:                 ${missingFromDb.length}`);
  console.log(`   Filas extras por duplicado:     ${totalDupeRows}`);
  console.log(`   numOdt vacíos en Excel:         ${excelData.reduce((a, e) => a + e.emptyNumOdtRows, 0)}`);
  console.log(`   anio/mes vacíos en Excel:       ${excelData.reduce((a, e) => a + e.emptyFechaRows, 0)}`);

  // ─── 5. ¿Dónde están las 4 filas que faltan? ───
  console.log(`\n🔍 ¿POR QUÉ 185 Y NO 189?`);
  const gap = 189 - totalExcelNumOdt; // si totalExcelNumOdt < 189
  if (gap !== 0) {
    console.log(`   Diferencia Excel vs 189: ${gap}`);
  }

  // Ver si las 4 que faltan están en missingFromDb
  console.log(`\n   Las ${missingFromDb.length} ausentes en DB son candidatas a importar.`);

  await PRISMA.$disconnect();
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
