interface StatusBadgeProps {
  status: string;
  variant?: 'success' | 'warning' | 'info' | 'gray' | 'danger' | 'neutral' | 'legacy' | 'active' | 'inactive';
  className?: string;
}

const VARIANT_MAP: Record<NonNullable<StatusBadgeProps['variant']>, string> = {
  // Legacy variants — bg-*-100 style (preserve existing callers)
  success:  'bg-green-100 text-green-800',
  warning:  'bg-yellow-100 text-yellow-800',
  info:     'bg-blue-100 text-blue-800',
  gray:     'bg-gray-100 text-gray-800',
  // Semantic variants — ring-1 style (BiS 2026, see DESIGN_FOUNDATIONS §4.2)
  danger:   'bg-red-50 text-red-700 ring-1 ring-red-200',
  neutral:  'bg-gray-100 text-gray-500 ring-1 ring-gray-200',
  legacy:   'bg-amber-50 text-amber-700 border border-amber-200',
  active:   'bg-green-50 text-green-700 border border-green-200',
  inactive: 'bg-gray-100 text-gray-500 border border-gray-200',
};

export function StatusBadge({
  status,
  variant = 'gray',
  className,
}: StatusBadgeProps) {
  return (
    <span
      className={`inline-block rounded-full px-2.5 py-1 text-xs font-medium ${VARIANT_MAP[variant]} ${className ?? ''}`.trim()}
    >
      {status}
    </span>
  );
}
