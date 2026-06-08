'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  Wrench,
  HardHat,
  ClipboardList,
  MapPin,
  Map as MapIcon,
  Route,
  BarChart3,
  Car,
  UserCog,
  FolderOpen,
  Receipt,
  Wifi,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';

const ICON_MAP: Record<string, LucideIcon> = {
  LayoutDashboard,
  Wrench,
  HardHat,
  ClipboardList,
  MapPin,
  MapIcon,
  Route,
  BarChart3,
  Car,
  UserCog,
  FolderOpen,
  Receipt,
  Wifi,
  ShieldCheck,
};

interface SidebarItemProps {
  href: string;
  icon: string;
  label: string;
}

export function SidebarItem({ href, icon, label }: SidebarItemProps) {
  const pathname = usePathname();
  const isActive = pathname === href || pathname.startsWith(href + '/');
  const Icon = ICON_MAP[icon] ?? LayoutDashboard;

  return (
    <Link
      href={href}
      aria-current={isActive ? 'page' : undefined}
      title={label}
      className={`group relative flex items-center gap-2.5 rounded-lg px-3 py-[7px] text-[13px] transition-all duration-150 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-indigo-400 focus-visible:ring-offset-1 focus-visible:ring-offset-transparent ${
        isActive
          ? 'bg-white/[0.11] font-semibold text-white shadow-[inset_0_0_0_1px_rgb(255,255,255,0.09),0_1px_4px_0_rgb(0,0,0,0.18)]'
          : 'font-normal text-slate-400 hover:bg-white/[0.06] hover:text-slate-200'
      }`}
    >
      {isActive && (
        <span
          aria-hidden="true"
          className="absolute left-0 top-[4px] bottom-[4px] w-[3px] rounded-r-sm"
          style={{ background: 'linear-gradient(180deg, #818CF8 0%, #4F46E5 100%)' }}
        />
      )}
      <Icon
        size={14}
        className={`shrink-0 transition-colors duration-150 ${
          isActive
            ? 'text-brand-secondary'
            : 'text-slate-500 group-hover:text-slate-300'
        }`}
      />
      <span className="truncate">{label}</span>
    </Link>
  );
}
