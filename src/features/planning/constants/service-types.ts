// Catálogo cerrado de tipos de servicio para planeación.
// El tipo seleccionado define la `actividad` guardada (no se captura texto libre).
export const PLANNING_SERVICE_TYPES = [
  'Instalación',
  'Reinstalación',
  'SAT',
  '5ta cámara',
  'Retiro',
  'Mantenimiento correctivo',
  'Mantenimiento preventivo',
] as const;

export type PlanningServiceType = (typeof PLANNING_SERVICE_TYPES)[number];

// El vehículo solo aporta en mantenimientos: se captura unidad(es) únicamente para estos tipos.
export const VEHICLE_REQUIRED_TYPES: readonly string[] = [
  'Mantenimiento correctivo',
  'Mantenimiento preventivo',
];

export function tipoRequiresVehicle(tipo: string): boolean {
  return VEHICLE_REQUIRED_TYPES.includes(tipo);
}
