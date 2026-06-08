'use client';

import { useState } from 'react';
import type { ConcentradoClientProps as Props } from '@/features/concentrado/types';
import { formatConcentradoCurrency as fmt } from '@/features/concentrado/utils/format';
import { PageHeader } from '@/shared/components/page-header';
import { NewOdsDialog } from '@/features/concentrado/components/new-ods-dialog';
import { FilterBar } from '@/features/concentrado/components/filter-bar';
import { ConcentradoTable } from '@/features/concentrado/components/concentrado-table';
import { KpiCard } from '@/features/concentrado/components/kpi-card';

// ── Main component ────────────────────────────────────────────────────────────

export function ConcentradoClient({ initialRows, initialKpis, serviceRates, equipmentRates, cedisRates }: Props) {
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [search, setSearch]         = useState('');
  const [filterCedis, setFilterCedis] = useState('');
  const [filterServicio, setFilterServicio] = useState('');
  const [filterEstatus, setFilterEstatus] = useState('');
  const [filterFacturado, setFilterFacturado] = useState('');

  const rows = initialRows;
  const kpis = initialKpis;

  const cedisOptions = Array.from(new Set(rows.map((r) => r.cedisNombre).filter(Boolean))) as string[];
  const servicioOptions = Array.from(new Set(rows.flatMap((r) => r.lines.map((l) => l.servicioNombre)).filter(Boolean))) as string[];

  const filtered = rows.filter((r) => {
    if (filterCedis && r.cedisNombre !== filterCedis) return false;
    if (filterEstatus && r.estatus !== filterEstatus) return false;
    if (filterFacturado === 'true' && !r.facturado) return false;
    if (filterFacturado === 'false' && r.facturado) return false;
    if (filterServicio && !r.lines.some((l) => l.servicioNombre === filterServicio)) return false;
    if (search) {
      const q = search.toLowerCase();
      const matchOds    = r.numOds.toLowerCase().includes(q);
      const matchTicket = r.ticket?.toLowerCase().includes(q) ?? false;
      const matchPlaca  = r.lines.some((l) => l.placa?.toLowerCase().includes(q));
      if (!matchOds && !matchTicket && !matchPlaca) return false;
    }
    return true;
  });

  function toggleExpand(id: number) {
    setExpandedId((prev) => (prev === id ? null : id));
  }

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-brand-bg">
      <PageHeader
        title="Concentrado ODTs"
        subtitle="Costos de servicio, viáticos, equipos y facturación"
        actions={<NewOdsDialog cedisRates={cedisRates} serviceRates={serviceRates} equipmentRates={equipmentRates} onDone={() => {}} />}
      />

      {/* KPIs */}
      <div className="flex-shrink-0 px-6 py-3 flex gap-3 overflow-x-auto">
        <KpiCard label="Total ODS"         value={String(kpis.totalOds)} />
        <KpiCard label="Total facturable"  value={fmt(kpis.totalFacturable)} accent="border-blue-200" />
        <KpiCard label="Servicios"         value={fmt(kpis.servicios)} />
        <KpiCard label="Viáticos"          value={fmt(kpis.viaticos)} />
        <KpiCard label="Equipos"           value={fmt(kpis.equipos)} />
        <KpiCard label="Pendiente facturar" value={fmt(kpis.pendienteFacturar)} accent="border-amber-200" />
        <KpiCard label="Facturado"         value={fmt(kpis.facturado)} accent="border-emerald-200" />
      </div>

      {/* Filters */}
      <FilterBar
        search={search} setSearch={setSearch}
        filterCedis={filterCedis} setFilterCedis={setFilterCedis}
        filterServicio={filterServicio} setFilterServicio={setFilterServicio}
        filterEstatus={filterEstatus} setFilterEstatus={setFilterEstatus}
        filterFacturado={filterFacturado} setFilterFacturado={setFilterFacturado}
        cedisOptions={cedisOptions}
        servicioOptions={servicioOptions}
        resultCount={filtered.length}
      />

      {/* Table */}
      <ConcentradoTable
        rows={filtered}
        totalRows={rows.length}
        expandedId={expandedId}
        toggleExpand={toggleExpand}
        serviceRates={serviceRates}
        equipmentRates={equipmentRates}
        cedisRates={cedisRates}
      />
    </div>
  );
}
