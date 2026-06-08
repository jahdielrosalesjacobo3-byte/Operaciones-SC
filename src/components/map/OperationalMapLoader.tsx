'use client';

import dynamic from 'next/dynamic';
import type { MapCedisItem } from '@/server/map/queries';

const OperationalMap = dynamic(
  () => import('@/components/map/OperationalMap'),
  {
    ssr: false,
    loading: () => (
      <div className="h-[480px] bg-gray-100 rounded-xl flex items-center justify-center">
        <p className="text-sm text-gray-400">Cargando mapa…</p>
      </div>
    ),
  },
);

interface Props {
  items: MapCedisItem[];
}

export default function OperationalMapLoader({ items }: Props) {
  return <OperationalMap items={items} />;
}
