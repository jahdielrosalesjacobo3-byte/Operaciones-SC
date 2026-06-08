import { LogOut } from 'lucide-react';

import { navigationGroups } from '@/config/navigation';
import { logoutAction } from '@/server/auth/actions';
import { SidebarItem } from './SidebarItem';

export const SHELL_GRADIENT =
  'linear-gradient(180deg, #0A0F1E 0%, #0C1221 45%, #0F172A 100%)';

export function SidebarBrand() {
  return (
    <div className="flex items-center gap-2.5">
      <div
        className="flex h-[22px] w-[22px] flex-shrink-0 items-center justify-center rounded-[5px]"
        style={{ background: 'linear-gradient(135deg, #4F46E5 0%, #6366F1 100%)', boxShadow: '0 2px 8px rgb(79 70 229 / 0.4)' }}
      >
        <span className="font-heading text-[9px] font-bold leading-none text-white tracking-tight">
          SC
        </span>
      </div>
      <h2 className="font-heading text-[13px] font-semibold tracking-tight text-white">
        Operaciones SC
      </h2>
    </div>
  );
}

export function SidebarContent() {
  return (
    <>
      {/* Brand mark */}
      <div className="px-4 pb-3 pt-4">
        <SidebarBrand />
      </div>

      <div className="mx-3 h-px bg-white/[0.07]" />

      <nav aria-label="Navegación principal" className="flex-1 overflow-y-auto px-2 py-2">
        {navigationGroups.map((group, groupIndex) => (
          <div key={group.label}>
            {groupIndex > 0 && (
              <div className="mx-1 mb-1 mt-2 h-px bg-white/[0.05]" />
            )}
            <p
              aria-hidden="true"
              className="px-3 pb-1 pt-2 text-[10px] uppercase tracking-widest text-slate-500"
            >
              {group.label}
            </p>
            <ul role="list" className="space-y-px">
              {group.items.map((item) => (
                <li key={item.href}>
                  <SidebarItem
                    href={item.href}
                    icon={item.icon}
                    label={item.label}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      <div className="mx-3 h-px bg-white/[0.07]" />
      <div className="flex items-center justify-between px-4 py-2">
        <p className="font-heading text-[10px] tracking-widest text-slate-600">v2026</p>
        <form action={logoutAction}>
          <button
            type="submit"
            className="flex cursor-pointer items-center gap-1.5 rounded-md px-2 py-1.5 text-[11px] text-slate-400 transition-colors duration-150 hover:bg-white/[0.06] hover:text-slate-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400"
          >
            <LogOut size={12} aria-hidden="true" />
            Cerrar sesión
          </button>
        </form>
      </div>
    </>
  );
}

export function Sidebar() {
  return (
    <aside
      className="hidden w-56 flex-col sm:flex"
      style={{ background: SHELL_GRADIENT }}
    >
      <SidebarContent />
    </aside>
  );
}
