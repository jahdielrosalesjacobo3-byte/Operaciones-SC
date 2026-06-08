export interface Stats {
  maintenanceCount: number;
  installationCount: number;
  lastImportDate: string;
  totalPlacas: number;
}

export interface PaginatedResult<T> {
  records: T[];
  total: number;
  page: number;
  limit: number;
}

export interface MaintenanceRecord {
  id: string;
  fecha: string;
  placa: string;
  equipo: string;
  estado: string;
}

export interface PaginationOptions {
  page: number;
  limit: number;
}

export interface VehicleEvent {
  __typename: 'maintenance' | 'installation';
  id: number;
  fecha: Date;
  anio: number;
  mes: number;
  mesNombre: string;
  placa: string;
  cedis: string;
  actividad: string;
  numOdt?: string | null;
  tipo?: string | null;
  factura?: string | null;
  ticket?: string | null;
}

export interface VehicleStats {
  total: number;
  maintenanceCount: number;
  installationCount: number;
  lastService: Date | null;
}

export type PlanningStatus =
  | 'PENDIENTE'
  | 'EN_PLANEACION'
  | 'PLANEADO'
  | 'LISTO_PARA_EJECUTAR'
  | 'BLOQUEADO';

export interface PlanningRecord {
  id: number;
  numOds: string | null;
  actividad: string | null;
  cedis: string | null;
  ciudad: string | null;
  estado: string | null;
  fechaPlaneada: Date | null;
  semana: string | null;
  prioridad: string | null;
  responsable: string | null;
  apoyo: string | null;
  vehiculo: string | null;
  materiales: string | null;
  documentos: string | null;
  status: string;
  observaciones: string | null;
  hojaOrigen: string | null;
  createdAt: Date;
  updatedAt: Date;
}
