export type ValidacionTipo = 'instalacion' | 'monitoreo';

export type ValidationView = 'inventario' | 'estado';

export type ValidationSection = 'captura' | 'historial';

export type ValidationService = 'instalacion' | 'correctivo' | 'preventivo';

export const SERVICE_LABELS: Record<ValidationService, string> = {
  instalacion: 'Instalación',
  correctivo: 'Correctivo',
  preventivo: 'Preventivo',
};

export const CHECKLIST_INSTALACION = [
  'GRABADOR',
  'DISCO_DURO',
  'SD',
  'CAMARA_1',
  'CAMARA_2',
  'CAMARA_3',
  'CAMARA_4',
  'CAMARA_5',
  'CAMARA_6',
  'MICROFONO_AMPLIFICADOR',
  'ANTENA_GPS_GPRS',
  'IMANES_PUERTAS',
  'EVIDENCIA_FOTOGRAFICA',
  'TX',
  'BOTON_TX',
  'SAT',
  'SIDS',
  'SIM_1_DVR',
  'SIM_2_SIDS',
] as const;

export const CHECKLIST_MONITOREO = [
  'CAMARA_1',
  'CAMARA_2',
  'CAMARA_3',
  'CAMARA_4',
  'CAMARA_5',
  'CAMARA_6',
  'EVIDENCIA_FOTOGRAFICA',
  'GRABACION_SERVIDOR',
  'GRABACION_DISCO',
  'GRABACION_SD',
  'AUDIO_BIDIRECCIONAL',
  'AUDIO_CANAL_1_4',
  'MARCO_AGUA',
  'GPS_DVR',
  'TX_PLATAFORMA',
  'BOTON_SOS_PLATAFORMA',
  'GPS_CORRECTO',
  'PARO_MOTOR',
  'HABILITADO_MOTOR',
  'PARO_RAMPA',
  'HABILITADO_RAMPA',
  'BOTON_PLATAFORMA',
  'BOTON_SAT_PLATAFORMA',
  'TX_SAT_PLATAFORMA',
] as const;

export interface MonitoreoGroup {
  id: string;
  label: string;
  items: readonly string[];
}

export const MONITOREO_GROUPS: MonitoreoGroup[] = [
  { id: 'camaras',   label: 'Cámaras',   items: ['CAMARA_1', 'CAMARA_2', 'CAMARA_3', 'CAMARA_4', 'CAMARA_5', 'CAMARA_6'] },
  { id: 'evidencia', label: 'Evidencia', items: ['EVIDENCIA_FOTOGRAFICA', 'BOTON_SAT_PLATAFORMA'] },
  { id: 'grabacion', label: 'Grabación', items: ['GRABACION_SERVIDOR', 'GRABACION_DISCO', 'GRABACION_SD'] },
  { id: 'audio',     label: 'Audio',     items: ['AUDIO_BIDIRECCIONAL', 'AUDIO_CANAL_1_4', 'MARCO_AGUA'] },
  { id: 'gps_tx',    label: 'GPS / TX',  items: ['GPS_DVR', 'TX_PLATAFORMA', 'BOTON_SOS_PLATAFORMA', 'GPS_CORRECTO', 'TX_SAT_PLATAFORMA'] },
  { id: 'control',   label: 'Control',   items: ['PARO_MOTOR', 'HABILITADO_MOTOR', 'PARO_RAMPA', 'HABILITADO_RAMPA', 'BOTON_PLATAFORMA'] },
];

export const CHECKLIST_LABELS: Record<string, string> = {
  GRABADOR: 'Grabador',
  DISCO_DURO: 'Disco Duro',
  SD: 'SD',
  CAMARA_1: 'Cámara 1',
  CAMARA_2: 'Cámara 2',
  CAMARA_3: 'Cámara 3',
  CAMARA_4: 'Cámara 4',
  CAMARA_5: 'Cámara 5',
  CAMARA_6: 'Cámara 6',
  MICROFONO_AMPLIFICADOR: 'Micrófono-amplificador',
  ANTENA_GPS_GPRS: 'Antena GPS y GPRS',
  IMANES_PUERTAS: 'Imanes de puertas',
  EVIDENCIA_FOTOGRAFICA: 'Evidencia Fotográfica',
  TX: 'TX',
  BOTON_TX: 'Botón TX',
  SAT: 'SAT',
  SIDS: 'SIDS',
  SIM_1_DVR: 'SIM 1 DVR',
  SIM_2_SIDS: 'SIM 2 SIDS',
  GRABACION_SERVIDOR: 'Grabación Servidor',
  GRABACION_DISCO: 'Grabación en Disco',
  GRABACION_SD: 'Grabación en SD',
  AUDIO_BIDIRECCIONAL: 'Audio bidireccional',
  AUDIO_CANAL_1_4: 'Audio canal 1/4',
  MARCO_AGUA: 'Marco de agua',
  GPS_DVR: 'GPS de DVR',
  TX_PLATAFORMA: 'TX en plataforma',
  BOTON_SOS_PLATAFORMA: 'Botón SOS Plataforma',
  GPS_CORRECTO: 'GPS correcto',
  PARO_MOTOR: 'Paro de motor',
  HABILITADO_MOTOR: 'Habilitado de motor',
  PARO_RAMPA: 'Paro de rampa',
  HABILITADO_RAMPA: 'Habilitado de rampa',
  BOTON_PLATAFORMA: 'Botón en plataforma',
  BOTON_SAT_PLATAFORMA: 'Botón SAT plataforma',
  TX_SAT_PLATAFORMA: 'TX SAT plataforma',
};

export type ValidationEstatus = 'completo' | 'parcial' | 'vacio';

export interface ValidationRow {
  id: number;
  tipo: ValidacionTipo;
  ot: string | null;
  region: string | null;
  unidad: string;
  fecha: Date;
  servicio: string | null;
  tecnico: string | null;
  ticket: string | null;
  totalItems: number;
  checkedItems: number;
  estatus: ValidationEstatus;
  // Populated for instalacion records using new quantity model
  inventoryItems?: { equipo: string; cantidad: number }[];
}

export interface ValidationKpis {
  total: number;
  completos: number;
  incompletos: number;
}

export interface ValidationInventoryKpis {
  total: number;
  totalPiezas: number;
  tiposUsados: number;
}
