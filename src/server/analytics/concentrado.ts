export interface ConcentradoTotals {
  viaticos: number;
  servicioTotal: number;
  equipoTotal: number;
  subtotal: number;
}

export function calcConcentradoSubtotal(
  viaticos: number,
  servicioTotal: number,
  equipoTotal: number,
): number {
  return viaticos + servicioTotal + equipoTotal;
}

export function summarizeConcentradoRows<
  T extends {
    subtotal: number;
    servicioTotal: number;
    viaticos: number;
    equipoTotal: number;
    facturado: boolean;
  },
>(rows: readonly T[]) {
  const totalOds = rows.length;
  const totalFacturable = rows.reduce((sum, row) => sum + row.subtotal, 0);
  const servicios = rows.reduce((sum, row) => sum + row.servicioTotal, 0);
  const viaticos = rows.reduce((sum, row) => sum + row.viaticos, 0);
  const equipos = rows.reduce((sum, row) => sum + row.equipoTotal, 0);
  const pendienteFacturar = rows
    .filter((row) => !row.facturado)
    .reduce((sum, row) => sum + row.subtotal, 0);
  const facturado = rows
    .filter((row) => row.facturado)
    .reduce((sum, row) => sum + row.subtotal, 0);

  return {
    totalOds,
    totalFacturable,
    servicios,
    viaticos,
    equipos,
    pendienteFacturar,
    facturado,
  };
}
