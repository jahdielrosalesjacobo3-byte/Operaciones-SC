export interface NavigationItem {
  href: string;
  label: string;
  icon: string;
}

export interface NavigationGroup {
  label: string;
  items: NavigationItem[];
}

export const navigationGroups: NavigationGroup[] = [
  {
    label: 'Operacional',
    items: [
      { href: '/dashboard', label: 'Dashboard', icon: 'LayoutDashboard' },
      { href: '/validacion', label: 'Validación', icon: 'ShieldCheck' },
      { href: '/mantenimientos', label: 'Mantenimientos', icon: 'Wrench' },
      { href: '/instalaciones', label: 'Instalaciones', icon: 'HardHat' },
    ],
  },
  {
    label: 'Logística',
    items: [
      { href: '/planeacion', label: 'Planeación', icon: 'ClipboardList' },
      { href: '/vehiculos', label: 'Vehículos', icon: 'Car' },
      { href: '/carriers', label: 'Carriers', icon: 'Wifi' },
      { href: '/cedis', label: 'CEDIS', icon: 'MapPin' },
      { href: '/rutas', label: 'Rutas', icon: 'Route' },
      { href: '/mapa', label: 'Mapa', icon: 'MapIcon' },
    ],
  },
  {
    label: 'Administración',
    items: [
      { href: '/concentrado', label: 'Concentrado', icon: 'BarChart3' },
      { href: '/viaticos', label: 'Viáticos', icon: 'Receipt' },
      { href: '/tecnicos', label: 'Técnicos', icon: 'UserCog' },
      { href: '/catalogos', label: 'Catálogos', icon: 'FolderOpen' },
    ],
  },
];

// Backward compat — keep existing consumers working
export const PRIMARY_NAV_ITEMS: NavigationItem[] = navigationGroups.flatMap((g) => g.items);
