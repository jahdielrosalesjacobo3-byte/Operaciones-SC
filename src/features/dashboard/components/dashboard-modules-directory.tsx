import Link from 'next/link';
import {
  Car,
  ClipboardList,
  FolderOpen,
  HardHat,
  Map as MapIcon,
  MapPin,
  Route,
  ShieldCheck,
  UserCog,
  Wifi,
  Wrench,
  type LucideIcon,
} from 'lucide-react';

import { DashboardSectionHeading } from './dashboard-section-heading';

interface DashboardModulesDirectoryProps {
  year: number;
}

interface PrimaryModule {
  label: string;
  href: string;
  description: string;
  Icon: LucideIcon;
}

interface DirectoryLink {
  label: string;
  href: string;
  Icon: LucideIcon;
}

interface DirectoryGroup {
  label: string;
  links: DirectoryLink[];
}

/**
 * Directorio jerárquico de módulos: 3 accesos primarios del flujo diario y un
 * directorio curado en dos grupos. Navegación curada, no exhaustiva: la
 * navegación completa vive en el sidebar.
 */
export function DashboardModulesDirectory({ year }: DashboardModulesDirectoryProps) {
  const primary: PrimaryModule[] = [
    {
      label: 'Mantenimientos',
      href: `/mantenimientos?year=${year}`,
      description: 'Correctivos, preventivos y búsqueda',
      Icon: Wrench,
    },
    {
      label: 'Instalaciones',
      href: `/instalaciones?year=${year}`,
      description: 'Registros por unidad y CEDIS',
      Icon: HardHat,
    },
    {
      label: 'Validación',
      href: '/validacion',
      description: 'Inventario técnico y estado por unidad',
      Icon: ShieldCheck,
    },
  ];

  const groups: DirectoryGroup[] = [
    {
      label: 'Logística',
      links: [
        { label: 'Planeación', href: '/planeacion', Icon: ClipboardList },
        { label: 'Vehículos', href: '/vehiculos', Icon: Car },
        { label: 'Rutas', href: `/rutas?year=${year}`, Icon: Route },
        { label: 'Mapa', href: `/mapa?year=${year}`, Icon: MapIcon },
      ],
    },
    {
      label: 'Control y catálogo',
      links: [
        { label: 'Carriers', href: '/carriers', Icon: Wifi },
        { label: 'CEDIS', href: `/cedis?year=${year}`, Icon: MapPin },
        { label: 'Técnicos', href: '/tecnicos', Icon: UserCog },
        { label: 'Catálogos', href: '/catalogos', Icon: FolderOpen },
      ],
    },
  ];

  return (
    <section className="mt-12">
      <DashboardSectionHeading
        title="Módulos operativos"
        description="Captura y consulta del flujo diario; logística y catálogo como acceso directo. La navegación completa vive en el menú lateral."
      />

      {/* Accesos primarios */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        {primary.map(({ label, href, description, Icon }) => (
          <Link
            key={href}
            href={href}
            className="group flex cursor-pointer items-center gap-3.5 rounded-xl border border-slate-200/80 bg-white px-4 py-3.5 shadow-sm transition-colors duration-150 hover:border-brand-primary/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60 focus-visible:ring-offset-2"
          >
            <span className="flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-600">
              <Icon size={16} aria-hidden="true" />
            </span>
            <span className="min-w-0">
              <span className="block text-[13px] font-semibold text-brand-text transition-colors duration-150 group-hover:text-brand-primary">
                {label}
              </span>
              <span className="block truncate text-[11px] leading-snug text-slate-500">
                {description}
              </span>
            </span>
          </Link>
        ))}
      </div>

      {/* Directorio secundario */}
      <div className="mt-7 grid grid-cols-1 gap-x-14 gap-y-6 lg:grid-cols-2">
        {groups.map((group) => (
          <div key={group.label}>
            <h3 className="mb-2 border-b border-slate-300/60 pb-1.5 font-heading text-[11px] font-semibold uppercase tracking-[1.2px] text-slate-600">
              {group.label}
            </h3>
            <ul role="list" className="grid grid-cols-2 gap-x-6">
              {group.links.map(({ label, href, Icon }) => (
                <li key={href}>
                  <Link
                    href={href}
                    className="group flex items-center gap-2.5 rounded-md py-2 pr-2 text-[13px] text-slate-700 transition-colors duration-150 hover:text-brand-primary focus:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary/60"
                  >
                    <Icon
                      size={14}
                      aria-hidden="true"
                      className="flex-shrink-0 text-slate-400 transition-colors duration-150 group-hover:text-brand-primary"
                    />
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </div>
    </section>
  );
}
