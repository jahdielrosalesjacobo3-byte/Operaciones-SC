'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';
import { Menu, X } from 'lucide-react';

import { SHELL_GRADIENT, SidebarBrand, SidebarContent } from './Sidebar';

/**
 * Barra superior + drawer de navegación para <sm. En sm+ no se renderiza nada
 * visible: el shell desktop conserva el sidebar fijo de 224px.
 */
export function MobileNav() {
  const [open, setOpen] = useState(false);
  const pathname = usePathname();

  // Cerrar el drawer al navegar a otra ruta (ajuste de estado durante render).
  const [lastPathname, setLastPathname] = useState(pathname);
  if (pathname !== lastPathname) {
    setLastPathname(pathname);
    setOpen(false);
  }

  // Cerrar con Escape mientras el drawer está abierto.
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') setOpen(false);
    }
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  return (
    <div className="flex-shrink-0 sm:hidden">
      {/* Top bar */}
      <div
        className="flex items-center justify-between py-2 pl-4 pr-2"
        style={{ background: SHELL_GRADIENT }}
      >
        <SidebarBrand />
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-expanded={open}
          aria-controls="mobile-nav-drawer"
          aria-label="Abrir navegación"
          className="flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-300 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
        >
          <Menu size={18} aria-hidden="true" />
        </button>
      </div>

      {/* Drawer */}
      {open && (
        <div id="mobile-nav-drawer" className="fixed inset-0 z-40 sm:hidden">
          <button
            type="button"
            onClick={() => setOpen(false)}
            aria-label="Cerrar navegación"
            className="absolute inset-0 cursor-pointer bg-slate-950/60"
          />
          <div
            className="relative flex h-full w-64 max-w-[82vw] flex-col shadow-[var(--shadow-lift,0_8px_28px_0_rgb(0,0,0,0.13))]"
            style={{ background: SHELL_GRADIENT }}
          >
            <button
              type="button"
              onClick={() => setOpen(false)}
              aria-label="Cerrar navegación"
              className="absolute right-2 top-2.5 flex h-11 w-11 cursor-pointer items-center justify-center rounded-lg text-slate-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
            >
              <X size={16} aria-hidden="true" />
            </button>
            <SidebarContent />
          </div>
        </div>
      )}
    </div>
  );
}
