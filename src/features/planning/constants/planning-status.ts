export const PLANNING_STATUS_LABEL: Record<string, string> = {
  PENDIENTE: 'Pendiente',
  EN_PLANEACION: 'En planeación',
  PLANEADO: 'Planeado',
  LISTO_PARA_EJECUTAR: 'Listo p/ ejecutar',
  BLOQUEADO: 'Bloqueado',
};

export const PLANNING_STATUS_BADGE: Record<string, string> = {
  PENDIENTE: 'bg-slate-100 text-slate-600',
  EN_PLANEACION: 'bg-blue-100 text-blue-700',
  PLANEADO: 'bg-amber-100 text-amber-700',
  LISTO_PARA_EJECUTAR: 'bg-emerald-100 text-emerald-700',
  BLOQUEADO: 'bg-red-100 text-red-700',
};

export const PLANNING_STATUS_KPI: Record<
  string,
  { accent: string; text: string; sub: string }
> = {
  PENDIENTE: {
    accent: 'border-slate-300',
    text: 'text-slate-500',
    sub: 'Sin asignar',
  },
  EN_PLANEACION: {
    accent: 'border-blue-400',
    text: 'text-blue-600',
    sub: 'En definición',
  },
  PLANEADO: {
    accent: 'border-amber-400',
    text: 'text-amber-600',
    sub: 'Definición completa',
  },
  LISTO_PARA_EJECUTAR: {
    accent: 'border-emerald-400',
    text: 'text-emerald-600',
    sub: 'Listo para campo',
  },
  BLOQUEADO: {
    accent: 'border-red-400',
    text: 'text-red-600',
    sub: 'Requiere atención',
  },
};

export const PLANNING_PRIORITY_COLOR: Record<string, string> = {
  Alta: 'text-red-600 font-semibold',
  Media: 'text-amber-600',
  Baja: 'text-slate-400',
};

export const PLANNING_STATUS_OPTIONS = [
  { value: 'PENDIENTE', label: 'Pendiente' },
  { value: 'EN_PLANEACION', label: 'En planeación' },
  { value: 'PLANEADO', label: 'Planeado' },
  { value: 'LISTO_PARA_EJECUTAR', label: 'Listo para ejecutar' },
  { value: 'BLOQUEADO', label: 'Bloqueado' },
] as const;
