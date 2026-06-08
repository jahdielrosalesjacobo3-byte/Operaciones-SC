'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { createViatico, deleteViatico } from '@/server/viaticos/actions';

// ── Types ─────────────────────────────────────────────────────────────────────

interface OtOption    { id: number; ot: string; proyecto: string; cliente: string | null }
interface MedioOption { id: number; nombre: string }

interface ViaticoRow {
  id: number;
  fecha: string;
  ticket: string | null;
  alimentos: number;
  transporte: number;
  gasolina: number;
  casetas: number;
  hospedaje: number;
  aditiva: number;
  solicitante: string | null;
  justificacion: string | null;
  total: number;
  ot: { ot: string; proyecto: string; cliente: string | null };
  medioPago: { nombre: string };
}

interface Kpis {
  totalRegistros: number;
  totalGeneral: number;
  alimentos: number;
  transporte: number;
  gasolina: number;
  casetas: number;
  hospedaje: number;
  aditiva: number;
}

interface Meta { limit: number; offset: number; count: number; total: number }

interface Props {
  initialRows: ViaticoRow[];
  initialMeta: Meta;
  initialKpis: Kpis;
  otCatalogos: OtOption[];
  mediosPago: MedioOption[];
}

// ── Style constants ───────────────────────────────────────────────────────────

const inputCls  = 'w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors';
const selectCls = 'w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary transition-colors';
const thCls     = 'text-left py-2.5 px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap';
const tdCls     = 'py-2.5 px-3 text-[13px] text-slate-700 whitespace-nowrap';
const tdMuted   = 'py-2.5 px-3 text-[13px] text-slate-400 whitespace-nowrap';

// ── Helpers ───────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString('es-MX', { style: 'currency', currency: 'MXN', maximumFractionDigits: 0 });
}
function fmtDate(d: string) {
  return new Date(d).toLocaleDateString('es-MX', { day: '2-digit', month: 'short', year: 'numeric' });
}

// ── KPI Card ──────────────────────────────────────────────────────────────────

function KpiCard({ label, value, accent }: { label: string; value: string; accent?: string }) {
  return (
    <div className={`bg-white rounded-xl border ${accent ?? 'border-slate-200'} px-4 py-3 min-w-[140px]`}>
      <p className="text-[11px] text-slate-500 mb-0.5">{label}</p>
      <p className="text-[15px] font-bold text-brand-text font-heading truncate">{value}</p>
    </div>
  );
}

// ── Currency Input ────────────────────────────────────────────────────────────

function CurrencyInput({ name, label, value, onChange }: {
  name: string; label: string; value: number; onChange: (v: number) => void;
}) {
  return (
    <div>
      <label className="block text-xs font-medium text-slate-600 mb-1">{label}</label>
      <input
        name={name}
        type="number"
        min="0"
        step="0.01"
        value={value || ''}
        onChange={(e) => onChange(parseFloat(e.target.value) || 0)}
        placeholder="0"
        className={inputCls}
      />
    </div>
  );
}

// ── New Viatico Dialog ────────────────────────────────────────────────────────

function NuevoViaticoDialog({
  otCatalogos,
  mediosPago,
}: { otCatalogos: OtOption[]; mediosPago: MedioOption[] }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  const [alimentos,  setAlimentos]  = useState(0);
  const [transporte, setTransporte] = useState(0);
  const [gasolina,   setGasolina]   = useState(0);
  const [casetas,    setCasetas]    = useState(0);
  const [hospedaje,  setHospedaje]  = useState(0);
  const [aditiva,    setAditiva]    = useState(0);

  const total = alimentos + transporte + gasolina + casetas + hospedaje + aditiva;

  function resetForm() {
    setAlimentos(0); setTransporte(0); setGasolina(0);
    setCasetas(0); setHospedaje(0); setAditiva(0);
  }

  function open()  { dialogRef.current?.showModal(); }
  function close() { dialogRef.current?.close(); resetForm(); }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      await createViatico(fd);
      router.refresh();
      close();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex items-center gap-1 px-4 h-8 text-xs font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md transition-colors duration-150"
      >
        + Nuevo viático
      </button>

      <dialog
        ref={dialogRef}
        className="rounded-xl shadow-2xl border border-slate-200 p-0 w-[560px] max-w-[95vw] bg-white"
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <form onSubmit={handleSubmit}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-brand-text font-heading">Nuevo viático</h2>
            <button type="button" onClick={close} className="w-7 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-base leading-none">✕</button>
          </div>

          <div className="px-6 py-5 space-y-4">
            {/* Row 1: OT + Medio de pago */}
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">OT <span className="text-red-500">*</span></label>
                <select name="otId" required className={selectCls}>
                  <option value="">Seleccionar OT…</option>
                  {otCatalogos.map((o) => (
                    <option key={o.id} value={o.id}>{o.ot} — {o.proyecto}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Medio de pago <span className="text-red-500">*</span></label>
                <select name="medioPagoId" required className={selectCls}>
                  <option value="">Seleccionar…</option>
                  {mediosPago.map((m) => (
                    <option key={m.id} value={m.id}>{m.nombre}</option>
                  ))}
                </select>
              </div>
            </div>

            {/* Row 2: Ticket + Fecha + Solicitante */}
            <div className="grid grid-cols-3 gap-3">
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Ticket</label>
                <input name="ticket" type="text" placeholder="Núm. de ticket" className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Fecha <span className="text-red-500">*</span></label>
                <input name="fecha" type="date" required className={inputCls} />
              </div>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">Solicitante</label>
                <input name="solicitante" type="text" placeholder="Nombre" className={inputCls} />
              </div>
            </div>

            {/* Currency grid */}
            <div className="grid grid-cols-3 gap-3">
              <CurrencyInput name="alimentos"  label="Alimentos"  value={alimentos}  onChange={setAlimentos} />
              <CurrencyInput name="transporte" label="Transporte" value={transporte} onChange={setTransporte} />
              <CurrencyInput name="gasolina"   label="Gasolina"   value={gasolina}   onChange={setGasolina} />
              <CurrencyInput name="casetas"    label="Casetas"    value={casetas}    onChange={setCasetas} />
              <CurrencyInput name="hospedaje"  label="Hospedaje"  value={hospedaje}  onChange={setHospedaje} />
              <CurrencyInput name="aditiva"    label="Aditiva"    value={aditiva}    onChange={setAditiva} />
            </div>

            {/* Total preview */}
            <div className="flex items-center justify-between rounded-lg bg-slate-50 px-4 py-2.5 border border-slate-200">
              <span className="text-sm font-medium text-slate-600">Total calculado</span>
              <span className="text-base font-bold text-brand-primary font-heading">{fmt(total)}</span>
            </div>

            {/* Justificación */}
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Justificación</label>
              <textarea name="justificacion" rows={2} placeholder="Motivo del viático (opcional)" className={`${inputCls} resize-none`} />
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 bg-slate-50 rounded-b-xl">
            <button type="button" onClick={close} className="px-4 py-1.5 text-sm text-slate-500 hover:text-slate-800 transition-colors">Cancelar</button>
            <button type="submit" disabled={pending} className="px-4 py-1.5 text-sm font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md disabled:opacity-50 transition-colors duration-150">
              {pending ? 'Guardando…' : 'Guardar'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

// ── Delete button ─────────────────────────────────────────────────────────────

function DeleteBtn({ id }: { id: number }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleDelete() {
    if (!confirm('¿Eliminar este viático?')) return;
    const fd = new FormData();
    fd.set('id', String(id));
    startTransition(async () => {
      await deleteViatico(fd);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleDelete}
      disabled={pending}
      className="px-2.5 py-1 text-[11px] font-medium rounded border text-red-600 border-red-200 hover:bg-red-50 transition-colors disabled:opacity-50"
    >
      Eliminar
    </button>
  );
}

// ── Main component ────────────────────────────────────────────────────────────

export function ViaticosClient({ initialRows, initialMeta, initialKpis, otCatalogos, mediosPago }: Props) {
  const [search, setSearch] = useState('');

  const filtered = initialRows.filter((r) => {
    if (!search) return true;
    const q = search.toLowerCase();
    return (
      r.ot.ot.toLowerCase().includes(q) ||
      r.ot.proyecto.toLowerCase().includes(q) ||
      (r.ticket ?? '').toLowerCase().includes(q) ||
      r.medioPago.nombre.toLowerCase().includes(q) ||
      (r.justificacion ?? '').toLowerCase().includes(q)
    );
  });

  const kpis = initialKpis;

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-brand-bg">
      {/* Header */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 h-[68px] flex items-center px-6 gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-[17px] font-bold text-brand-text font-heading leading-tight">Viáticos</h1>
          <p className="text-[12px] text-slate-400 mt-0.5">{initialMeta.total} registros</p>
        </div>
      </header>

      <div className="flex-1 overflow-auto min-h-0 px-6 py-5 space-y-5">

        {/* KPIs */}
        <div className="flex flex-wrap gap-3">
          <KpiCard label="Total general"  value={fmt(kpis.totalGeneral)} accent="border-brand-primary/40" />
          <KpiCard label="Registros"       value={String(kpis.totalRegistros)} />
          <KpiCard label="Alimentos"       value={fmt(kpis.alimentos)} />
          <KpiCard label="Transporte"      value={fmt(kpis.transporte)} />
          <KpiCard label="Gasolina"        value={fmt(kpis.gasolina)} />
          <KpiCard label="Casetas"         value={fmt(kpis.casetas)} />
          <KpiCard label="Hospedaje"       value={fmt(kpis.hospedaje)} />
          <KpiCard label="Aditiva"         value={fmt(kpis.aditiva)} />
        </div>

        {/* Toolbar */}
        <div className="flex items-center gap-3">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar OT, ticket, medio de pago…"
            className="w-72 px-3 h-[34px] text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors"
          />
          <NuevoViaticoDialog otCatalogos={otCatalogos} mediosPago={mediosPago} />
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          {filtered.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-400">
              {search ? `Sin resultados para "${search}"` : 'Sin viáticos registrados'}
            </div>
          ) : (
            <table className="w-full border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200">
                  <th className={thCls}>Fecha</th>
                  <th className={thCls}>OT</th>
                  <th className={thCls}>Proyecto</th>
                  <th className={thCls}>Medio de pago</th>
                  <th className={thCls}>Ticket</th>
                  <th className={thCls}>Solicitante</th>
                  <th className={`${thCls} text-right`}>Total</th>
                  <th className="py-2.5 px-3 w-24"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filtered.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50 transition-colors">
                    <td className={tdMuted}>{fmtDate(r.fecha)}</td>
                    <td className={`${tdCls} font-medium font-mono`}>{r.ot.ot}</td>
                    <td className={tdCls}>{r.ot.proyecto}</td>
                    <td className={tdMuted}>{r.medioPago.nombre}</td>
                    <td className={tdMuted}>{r.ticket ?? '—'}</td>
                    <td className={tdMuted}>{r.solicitante ?? '—'}</td>
                    <td className={`${tdCls} text-right font-semibold text-brand-primary`}>{fmt(r.total)}</td>
                    <td className="py-2.5 px-3 text-right">
                      <DeleteBtn id={r.id} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
