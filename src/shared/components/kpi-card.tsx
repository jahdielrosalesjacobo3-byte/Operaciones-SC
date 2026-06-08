import Link from 'next/link';

interface KpiCardProps {
  label: string;
  value: number | string;
  sub?: string;
  href?: string;
  /** 'default' = text-2xl (historial 3-col). 'large' = text-3xl (360° 4-col). */
  size?: 'default' | 'large';
  'aria-label'?: string;
}

export function KpiCard({
  label,
  value,
  sub,
  href,
  size = 'default',
  'aria-label': ariaLabel,
}: KpiCardProps) {
  const formatted =
    typeof value === 'number' ? value.toLocaleString('es-MX') : value;

  const valueClass =
    size === 'large'
      ? 'text-3xl font-bold text-brand-text tabular-nums'
      : 'text-2xl font-bold text-brand-text tabular-nums';

  const inner = (
    <>
      <p className="text-[11px] font-semibold uppercase tracking-wide text-gray-400 mb-1">
        {label}
      </p>
      <p className={valueClass}>{formatted}</p>
      {sub && <p className="text-[11px] text-gray-400 mt-0.5">{sub}</p>}
    </>
  );

  if (href) {
    return (
      <Link
        href={href}
        aria-label={ariaLabel ?? `Ver detalle de ${label}`}
        className="block rounded-xl border border-gray-200 bg-white p-4 shadow-sm cursor-pointer hover:border-brand-primary/40 hover:shadow-[var(--shadow-card)] transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-2"
      >
        {inner}
      </Link>
    );
  }

  return (
    <div className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
      {inner}
    </div>
  );
}
