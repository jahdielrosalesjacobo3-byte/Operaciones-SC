"""
Script: exportar_instalaciones_excel.py
Purpose: Exportar instalaciones a Excel con formato de reporte
"""

import io
import sys
from datetime import datetime

from openpyxl import Workbook
from openpyxl.styles import (
    Alignment,
    Border,
    Font,
    PatternFill,
    Side,
    Border as BorderObj,
)
from openpyxl.utils import get_column_letter

# Add project root to path
sys.path.insert(0, ".")
from prisma import PRISMA  # noqa: E402


def build_excel(rows: list[dict]) -> io.BytesIO:
    """Build Excel workbook with report formatting."""
    wb = Workbook()
    ws = wb.active
    ws.title = "Instalaciones"

    # Column config: (header, width)
    columns = [
        ("Año", 8),
        ("Mes", 12),
        ("Periodo", 12),
        ("Ticket", 14),
        ("N° ODT", 14),
        ("Actividad", 20),
        ("Cedis", 16),
        ("Placa", 14),
        ("Factura", 14),
        ("Hoja de Origen", 20),
        ("Fecha Creación (SAP)", 22),
    ]

    # Styles
    header_fill = PatternFill(start_color="1F4E79", end_color="1F4E79", fill_type="solid")
    header_font = Font(name="Calibri", bold=True, color="FFFFFF", size=11)
    cell_font = Font(name="Calibri", size=11)
    thin_border = BorderObj(
        left=Side(style="thin"),
        right=Side(style="thin"),
        top=Side(style="thin"),
        bottom=Side(style="thin"),
    )
    center_align = Alignment(horizontal="center", vertical="center", wrap_text=True)

    # Write header
    for col_idx, (header, width) in enumerate(columns, 1):
        cell = ws.cell(row=1, column=col_idx, value=header)
        cell.fill = header_fill
        cell.font = header_font
        cell.alignment = center_align
        cell.border = thin_border
        ws.column_dimensions[get_column_letter(col_idx)].width = width

    # Write data
    for row_idx, row in enumerate(rows, 2):
        values = [
            row["anio"],
            row["mes"],
            row["periodo"],
            row["ticket"] or "",
            row["num_odt"] or "",
            row["actividad"] or "",
            row["cedis"] or "",
            row["placa"] or "",
            row["factura"] or "",
            row["hoja_origen"] or "",
            (row["fecha_creacion"].strftime("%Y-%m-%d") if row["fecha_creacion"] else ""),
        ]
        for col_idx, value in enumerate(values, 1):
            cell = ws.cell(row=row_idx, column=col_idx, value=value)
            cell.font = cell_font
            cell.alignment = center_align
            cell.border = thin_border

    # Freeze top row
    ws.freeze_panes = "A2"

    # Auto-filter
    ws.auto_filter.ref = f"A1:{get_column_letter(len(columns))}{len(rows) + 1}"

    output = io.BytesIO()
    wb.save(output)
    output.seek(0)
    return output


async def main():
    print("Exportando instalaciones a Excel...")

    installations = await PRISMA.installation.find_many(
        order={"ticket": "asc"},
        select={
            "anio": True,
            "mes": True,
            "periodo": True,
            "ticket": True,
            "num_odt": True,
            "actividad": True,
            "cedis": True,
            "placa": True,
            "factura": True,
            "hoja_origen": True,
            "fecha_creacion": True,
        },
    )

    # Convert Prisma record dicts to plain dicts for Excel
    rows: list[dict] = []
    for inst in installations:
        rows.append({
            "anio": inst.get("anio"),
            "mes": inst.get("mes"),
            "periodo": inst.get("periodo"),
            "ticket": inst.get("ticket"),
            "num_odt": inst.get("num_odt"),
            "actividad": inst.get("actividad"),
            "cedis": inst.get("cedis"),
            "placa": inst.get("placa"),
            "factura": inst.get("factura"),
            "hoja_origen": inst.get("hoja_origen"),
            "fecha_creacion": inst.get("fecha_creacion"),
        })

    excel_bytes = build_excel(rows)

    output_path = "instalaciones_reporte.xlsx"
    with open(output_path, "wb") as f:
        f.write(excel_bytes)

    print(f"  Exportadas {len(rows)} instalaciones")
    print(f"  Archivo: {output_path}")
    print(f"  Generado: {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}")


if __name__ == "__main__":
    import asyncio  # noqa: E303
    asyncio.run(main())
