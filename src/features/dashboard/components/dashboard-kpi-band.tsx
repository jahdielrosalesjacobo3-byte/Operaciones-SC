import Link from 'next/link';

export interface KpiBandItem {
  label: string;
  value: string;
  sub: string;
  href?: string;
  /**
   * Tono semántico del valor (Regla de Semántica Fija): amber = pendiente,
   * violet = preventivo, blue = instalación/info, emerald/red = delta
   * positivo/negativo. Tinta por defecto.
   */
  tone?: 'amber' | 'violet' | 'blue' | 'emerald' | 'red';
}

const TONE: Record<NonNullable<KpiBandItem['tone']>, string> = {
  amber:   'text-amber-700',
  violet:  'text-violet-700',
  blue:    'text-blue-700',
  emerald: 'text-emerald-700',
  red:     'text-red-700',
};

interface DashboardKpiBandProps {
  items: KpiBandItem[];
}

/**
 * Cinta de indicadores abierta: pares label/valor sobre el canvas, separados
 * por hairlines (gap-px sobre fondo slate) y reglas horizontales. Sin cards.
 */
export function DashboardKpiBand({ items }: DashboardKpiBandProps) {
  if (items.length === 0) return null;

  return (
    <div className="mb-10 border-y border-slate-300/60 bg-slate-300/50">
      <div className="grid grid-cols-2 gap-px sm:grid-cols-3 lg:grid-cols-6">
        {items.map(({ label, value, sub, href, tone }) => {
          const content = (
            <>
              <p className="cockpit-label leading-tight">{label}</p>
              <p className={`mt-2 font-heading text-[20px] font-bold leading-none tabular-nums ${tone ? TONE[tone] : 'text-brand-text'}`}>
                {value}
              </p>
              <p className="mt-1 text-[10px] leading-snug text-slate-500">{sub}</p>
            </>
          );

          if (href) {
            return (
              <Link
                key={label}
                href={href}
                aria-label={`Ver detalle de ${label}`}
                className="block bg-brand-bg px-4 py-3.5 transition-colors duration-150 hover:bg-white/70 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brand-primary"
              >
                {content}
              </Link>
            );
          }

          return (
            <div key={label} className="bg-brand-bg px-4 py-3.5">
              {content}
            </div>
          );
        })}
      </div>
    </div>
  );
}
