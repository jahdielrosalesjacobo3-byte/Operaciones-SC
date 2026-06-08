import { MobileNav } from '@/components/MobileNav';
import { Sidebar } from '@/components/Sidebar';

/**
 * Shell operacional (sidebar desktop + nav móvil). Vive en el route group
 * (app) para que /login quede fuera del shell sin alterar URLs públicas.
 */
export default function AppLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <div className="flex h-screen flex-col bg-brand-bg sm:flex-row">
      <Sidebar />
      <MobileNav />
      <main className="flex min-h-0 flex-1 flex-col overflow-hidden">
        {children}
      </main>
    </div>
  );
}
