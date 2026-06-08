interface DashboardSectionHeadingProps {
  title: string;
  /** Descripción corta bajo el título (11px slate). */
  description?: React.ReactNode;
  /** Línea mono compacta alineada a la derecha (stats del periodo). */
  stats?: React.ReactNode;
}

/**
 * Encabezado de sección del dashboard: un solo h2 con tick indigo debajo.
 * La variación entre secciones la dan `description` y `stats`, no el marco.
 */
export function DashboardSectionHeading({ title, description, stats }: DashboardSectionHeadingProps) {
  return (
    <div className="mb-5 flex flex-wrap items-end justify-between gap-x-10 gap-y-2.5">
      <div className="min-w-0">
        <h2 className="text-[15px] font-semibold leading-tight text-brand-text">{title}</h2>
        <span aria-hidden="true" className="mt-1.5 block h-[3px] w-10 rounded-full bg-brand-primary" />
        {description && <p className="mt-2 max-w-2xl text-[11px] leading-relaxed text-slate-500">{description}</p>}
      </div>
      {stats && (
        <p className="font-heading text-[11px] leading-relaxed text-slate-500">{stats}</p>
      )}
    </div>
  );
}
