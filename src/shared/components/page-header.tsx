interface PageHeaderProps {
  title: string;
  subtitle?: React.ReactNode;
  actions?: React.ReactNode;
}

export function PageHeader({ title, subtitle, actions }: PageHeaderProps) {
  return (
    <header className="relative flex flex-shrink-0 flex-col gap-3 border-b border-slate-200/70 bg-white/92 px-4 py-3.5 shadow-[0_1px_4px_0_rgb(0,0,0,0.05)] backdrop-blur-sm sm:flex-row sm:items-center sm:gap-4 sm:px-6">
      <div className="min-w-0 sm:flex-1">
        <h1 className="font-heading text-[17px] font-bold leading-tight tracking-tight text-brand-text">
          {title}
        </h1>
        {subtitle && (
          <p className="mt-0.5 text-[12px] leading-snug text-slate-500">{subtitle}</p>
        )}
      </div>
      {actions && <div className="min-w-0 max-w-full flex-shrink-0">{actions}</div>}
    </header>
  );
}
