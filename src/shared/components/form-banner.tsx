const BANNER_CLASSES = {
  success: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  error:   'bg-red-50 text-red-700 ring-1 ring-red-200',
  warning: 'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  info:    'bg-blue-50 text-blue-700 ring-1 ring-blue-200',
} as const;

interface FormBannerProps {
  type: keyof typeof BANNER_CLASSES;
  children: React.ReactNode;
  className?: string;
}

export function FormBanner({ type, children, className }: FormBannerProps) {
  return (
    <div
      role="alert"
      className={`rounded-lg px-4 py-2.5 text-xs ${BANNER_CLASSES[type]}${className ? ` ${className}` : ''}`}
    >
      {children}
    </div>
  );
}
