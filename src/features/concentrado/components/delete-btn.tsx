'use client';

import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { deleteConcentradoRow } from '@/server/concentrado/actions';

export function DeleteBtn({ id }: { id: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleDelete() {
    if (!confirm('¿Eliminar esta ODS y todas sus líneas?')) return;
    const fd = new FormData();
    fd.set('id', String(id));
    startTransition(async () => {
      await deleteConcentradoRow(fd);
      router.refresh();
    });
  }

  return (
    <button type="button" onClick={handleDelete} disabled={pending} className="inline-flex items-center px-2.5 h-6 text-[11px] font-medium text-red-600 border border-red-200 hover:bg-red-50 rounded transition-colors disabled:opacity-50">
      Eliminar
    </button>
  );
}
