export interface CardGridProps {
  children: React.ReactNode;
  size?: 'sm' | 'md' | 'lg';
}

const SIZE_MAP: Record<NonNullable<CardGridProps['size']>, string> = {
  sm: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
  md: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
  lg: 'grid-cols-1 sm:grid-cols-2 xl:grid-cols-4',
};

export function CardGrid({ children, size = 'lg' }: CardGridProps) {
  return <div className={`grid ${SIZE_MAP[size]} gap-4`}>{children}</div>;
}
