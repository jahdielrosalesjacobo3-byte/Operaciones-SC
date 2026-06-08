export interface EquipmentLine {
  id: number;
  equipmentName: string;
  quantity: number;
  unitPrice: number;
  total: number;
}

export interface OdtLine {
  id: number;
  odtId: number;
  ticket: string | null;
  fecha: string | null;
  servicioNombre: string | null;
  cedisNombre: string | null;
  placa: string | null;
  estatus: string | null;
  viaticos: number;
  servicioTotal: number;
  equipoTotal: number;
  subtotal: number;
  observaciones: string | null;
  equipmentLines: EquipmentLine[];
}

export interface OdtRow {
  id: number;
  numOds: string;
  ticket: string | null;
  fecha: string | null;
  cedisNombre: string | null;
  estatus: string | null;
  viaticos: number;
  servicioTotal: number;
  equipoTotal: number;
  subtotal: number;
  factura: string | null;
  facturado: boolean;
  fechaFactura: string | null;
  observaciones: string | null;
  lines: OdtLine[];
}

export interface ServiceRate {
  id: number;
  name: string;
  price: number;
}

export interface EquipmentRate {
  id: number;
  name: string;
  price: number;
}

export interface CedisRate {
  id: number;
  cedisName: string;
  viaticos: number;
}

export interface ConcentradoKpis {
  totalOds: number;
  totalFacturable: number;
  servicios: number;
  viaticos: number;
  equipos: number;
  pendienteFacturar: number;
  facturado: number;
}

export interface ConcentradoClientProps {
  initialRows: OdtRow[];
  initialKpis: ConcentradoKpis;
  serviceRates: ServiceRate[];
  equipmentRates: EquipmentRate[];
  cedisRates: CedisRate[];
}
