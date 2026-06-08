'use client';

import { useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  createTechnician, toggleTechnicianActive,
  createCedis, toggleCedisActive,
  createVehicle, toggleVehicleActive,
} from '@/server/catalogs/actions';
import {
  createOtCatalogo, toggleOtCatalogoActive,
  createMedioPago, toggleMedioPagoActive,
} from '@/server/viaticos/actions';

type Tab = 'technicians' | 'cedis' | 'vehicles' | 'ot' | 'mediosPago';

interface Technician { id: number; name: string; phone: string | null; specialty: string | null; baseCedis: string | null; active: boolean }
interface CedisRow    { id: number; name: string; municipality: string | null; state: string | null; active: boolean }
interface VehicleRow  { id: number; name: string; plate: string | null; type: string | null; active: boolean }
interface OtRow       { id: number; ot: string; proyecto: string; cliente: string | null; activo: boolean }
interface MedioPagoRow { id: number; nombre: string; activo: boolean }

interface Props {
  technicians: Technician[];
  cedisList:   CedisRow[];
  vehicles:    VehicleRow[];
  otCatalogos: OtRow[];
  mediosPago:  MedioPagoRow[];
}

const inputCls = 'w-full px-3 py-1.5 text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors';
const thCls    = 'text-left py-2.5 px-3 text-[10px] font-semibold text-slate-500 uppercase tracking-wide whitespace-nowrap';
const tdCls    = 'py-2.5 px-3 text-[13px] text-slate-700 whitespace-nowrap';
const tdMuted  = 'py-2.5 px-3 text-[13px] text-slate-400 whitespace-nowrap';

function Badge({ active }: { active: boolean }) {
  return (
    <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[11px] font-semibold ${active ? 'bg-emerald-100 text-emerald-700' : 'bg-slate-100 text-slate-500'}`}>
      {active ? 'Activo' : 'Inactivo'}
    </span>
  );
}

function ToggleBtn({ action, id, active }: { action: (fd: FormData) => Promise<void>; id: number; active: boolean }) {
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function handleToggle() {
    const fd = new FormData();
    fd.set('id', String(id));
    startTransition(async () => {
      await action(fd);
      router.refresh();
    });
  }

  return (
    <button
      type="button"
      onClick={handleToggle}
      disabled={pending}
      className={`px-2.5 py-1 text-[11px] font-medium rounded border transition-colors disabled:opacity-50 ${
        active
          ? 'text-red-600 border-red-200 hover:bg-red-50'
          : 'text-emerald-600 border-emerald-200 hover:bg-emerald-50'
      }`}
    >
      {active ? 'Desactivar' : 'Activar'}
    </button>
  );
}

function CreateDialog({
  title,
  fields,
  action,
  onDone,
}: {
  title: string;
  fields: { name: string; label: string; placeholder?: string; required?: boolean }[];
  action: (fd: FormData) => Promise<void>;
  onDone: () => void;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef   = useRef<HTMLFormElement>(null);
  const [pending, startTransition] = useTransition();
  const router = useRouter();

  function open()  { dialogRef.current?.showModal(); }
  function close() { dialogRef.current?.close(); formRef.current?.reset(); }

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const fd = new FormData(e.currentTarget);
    startTransition(async () => {
      await action(fd);
      router.refresh();
      close();
      onDone();
    });
  }

  return (
    <>
      <button
        type="button"
        onClick={open}
        className="inline-flex items-center gap-1 px-4 h-8 text-xs font-semibold text-white bg-brand-primary hover:bg-brand-secondary rounded-md transition-colors duration-150"
      >
        + Nuevo
      </button>

      <dialog
        ref={dialogRef}
        className="rounded-xl shadow-2xl border border-slate-200 p-0 w-[480px] max-w-[95vw] bg-white"
        onClick={(e) => { if (e.target === e.currentTarget) close(); }}
      >
        <form ref={formRef} onSubmit={handleSubmit}>
          <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200">
            <h2 className="text-base font-semibold text-brand-text font-heading">{title}</h2>
            <button type="button" onClick={close} className="w-7 h-7 flex items-center justify-center rounded text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors text-base leading-none">✕</button>
          </div>
          <div className="px-6 py-5 space-y-3">
            {fields.map((f) => (
              <div key={f.name}>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  {f.label}{f.required && <span className="text-red-500 ml-0.5">*</span>}
                </label>
                <input
                  name={f.name}
                  type="text"
                  placeholder={f.placeholder}
                  required={f.required}
                  className={inputCls}
                />
              </div>
            ))}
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

export function CatalogsClient({ technicians, cedisList, vehicles, otCatalogos, mediosPago }: Props) {
  const [tab, setTab]           = useState<Tab>('technicians');
  const [search, setSearch]     = useState('');

  const tabCls = (t: Tab) =>
    t === tab
      ? 'flex items-center gap-1.5 px-4 h-10 text-[13px] font-semibold text-brand-primary border-b-2 border-brand-primary cursor-pointer select-none'
      : 'flex items-center gap-1.5 px-4 h-10 text-[13px] text-slate-500 hover:text-slate-800 cursor-pointer select-none';

  const filterLower = search.toLowerCase();

  const filteredTechs    = technicians.filter((t) => t.name.toLowerCase().includes(filterLower));
  const filteredCedis    = cedisList.filter((c) => c.name.toLowerCase().includes(filterLower) || (c.state ?? '').toLowerCase().includes(filterLower));
  const filteredVehicles = vehicles.filter((v) => v.name.toLowerCase().includes(filterLower) || (v.plate ?? '').toLowerCase().includes(filterLower));
  const filteredOt       = otCatalogos.filter((o) => o.ot.toLowerCase().includes(filterLower) || o.proyecto.toLowerCase().includes(filterLower) || (o.cliente ?? '').toLowerCase().includes(filterLower));
  const filteredMedios   = mediosPago.filter((m) => m.nombre.toLowerCase().includes(filterLower));

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-brand-bg">
      {/* Header */}
      <header className="flex-shrink-0 bg-white border-b border-slate-200 h-[68px] flex items-center px-6 gap-4">
        <div className="flex-1 min-w-0">
          <h1 className="text-[17px] font-bold text-brand-text font-heading leading-tight">Catálogos</h1>
          <p className="text-[12px] text-slate-400 mt-0.5">Técnicos, CEDIS y vehículos disponibles para planeación</p>
        </div>
      </header>

      {/* Tabs */}
      <div className="flex-shrink-0 bg-white border-b border-slate-200 flex items-end px-6 gap-1">
        <button className={tabCls('technicians')} onClick={() => { setTab('technicians'); setSearch(''); }}>
          Técnicos <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-semibold">{technicians.length}</span>
        </button>
        <button className={tabCls('cedis')} onClick={() => { setTab('cedis'); setSearch(''); }}>
          CEDIS <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-semibold">{cedisList.length}</span>
        </button>
        <button className={tabCls('vehicles')} onClick={() => { setTab('vehicles'); setSearch(''); }}>
          Vehículos <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-semibold">{vehicles.length}</span>
        </button>
        <button className={tabCls('ot')} onClick={() => { setTab('ot'); setSearch(''); }}>
          OT <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-semibold">{otCatalogos.length}</span>
        </button>
        <button className={tabCls('mediosPago')} onClick={() => { setTab('mediosPago'); setSearch(''); }}>
          Medios de pago <span className="text-[10px] bg-slate-100 text-slate-500 px-1.5 py-0.5 rounded-full font-semibold">{mediosPago.length}</span>
        </button>
      </div>

      {/* Content */}
      <div className="flex-1 overflow-auto min-h-0 px-6 py-5">

        {/* Toolbar */}
        <div className="flex items-center gap-3 mb-4">
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Buscar..."
            className="w-60 px-3 h-[34px] text-sm border border-slate-300 rounded-md bg-white focus:outline-none focus:border-brand-primary focus:ring-1 focus:ring-brand-primary/30 transition-colors"
          />

          {tab === 'technicians' && (
            <CreateDialog
              title="Nuevo técnico"
              action={createTechnician}
              onDone={() => {}}
              fields={[
                { name: 'name',      label: 'Nombre',       placeholder: 'Nombre completo', required: true },
                { name: 'phone',     label: 'Teléfono',     placeholder: 'Opcional' },
                { name: 'specialty', label: 'Especialidad', placeholder: 'Opcional' },
                { name: 'baseCedis', label: 'CEDIS base',   placeholder: 'Opcional' },
              ]}
            />
          )}
          {tab === 'cedis' && (
            <CreateDialog
              title="Nuevo CEDIS"
              action={createCedis}
              onDone={() => {}}
              fields={[
                { name: 'name',         label: 'Nombre',       placeholder: 'Nombre del CEDIS', required: true },
                { name: 'municipality', label: 'Municipio',    placeholder: 'Opcional' },
                { name: 'state',        label: 'Estado',       placeholder: 'Opcional' },
                { name: 'address',      label: 'Dirección',    placeholder: 'Opcional' },
              ]}
            />
          )}
          {tab === 'vehicles' && (
            <CreateDialog
              title="Nuevo vehículo"
              action={createVehicle}
              onDone={() => {}}
              fields={[
                { name: 'name',  label: 'Nombre / descripción', placeholder: 'Ej. Sprinter blanco', required: true },
                { name: 'plate', label: 'Placa',                placeholder: 'Ej. XAB-123' },
                { name: 'type',  label: 'Tipo',                 placeholder: 'Ej. Van, Pickup' },
              ]}
            />
          )}
          {tab === 'ot' && (
            <CreateDialog
              title="Nueva OT"
              action={createOtCatalogo}
              onDone={() => {}}
              fields={[
                { name: 'ot',       label: 'OT',       placeholder: 'Ej. OT-2025-001', required: true },
                { name: 'proyecto', label: 'Proyecto', placeholder: 'Nombre del proyecto', required: true },
                { name: 'cliente',  label: 'Cliente',  placeholder: 'Opcional' },
              ]}
            />
          )}
          {tab === 'mediosPago' && (
            <CreateDialog
              title="Nuevo medio de pago"
              action={createMedioPago}
              onDone={() => {}}
              fields={[
                { name: 'nombre', label: 'Nombre', placeholder: 'Ej. TAG CALCOMANIA, TOKA, TARJETA BBVA', required: true },
              ]}
            />
          )}
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">

          {/* Technicians table */}
          {tab === 'technicians' && (
            filteredTechs.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">Sin técnicos{search ? ` para "${search}"` : ''}</div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className={thCls}>Nombre</th>
                    <th className={thCls}>Teléfono</th>
                    <th className={thCls}>Especialidad</th>
                    <th className={thCls}>CEDIS base</th>
                    <th className={thCls}>Estatus</th>
                    <th className="py-2.5 px-3 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredTechs.map((t) => (
                    <tr key={t.id} className="hover:bg-slate-50 transition-colors">
                      <td className={`${tdCls} font-medium`}>{t.name}</td>
                      <td className={tdMuted}>{t.phone ?? '—'}</td>
                      <td className={tdMuted}>{t.specialty ?? '—'}</td>
                      <td className={tdMuted}>{t.baseCedis ?? '—'}</td>
                      <td className={tdCls}><Badge active={t.active} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <ToggleBtn action={toggleTechnicianActive} id={t.id} active={t.active} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {/* CEDIS table */}
          {tab === 'cedis' && (
            filteredCedis.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">Sin CEDIS{search ? ` para "${search}"` : ''}</div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className={thCls}>Nombre</th>
                    <th className={thCls}>Municipio</th>
                    <th className={thCls}>Estado</th>
                    <th className={thCls}>Estatus</th>
                    <th className="py-2.5 px-3 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredCedis.map((c) => (
                    <tr key={c.id} className="hover:bg-slate-50 transition-colors">
                      <td className={`${tdCls} font-medium`}>{c.name}</td>
                      <td className={tdMuted}>{c.municipality ?? '—'}</td>
                      <td className={tdMuted}>{c.state ?? '—'}</td>
                      <td className={tdCls}><Badge active={c.active} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <ToggleBtn action={toggleCedisActive} id={c.id} active={c.active} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {/* Vehicles table */}
          {tab === 'vehicles' && (
            filteredVehicles.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">Sin vehículos{search ? ` para "${search}"` : ''}</div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className={thCls}>Nombre</th>
                    <th className={thCls}>Placa</th>
                    <th className={thCls}>Tipo</th>
                    <th className={thCls}>Estatus</th>
                    <th className="py-2.5 px-3 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredVehicles.map((v) => (
                    <tr key={v.id} className="hover:bg-slate-50 transition-colors">
                      <td className={`${tdCls} font-medium`}>{v.name}</td>
                      <td className={tdMuted}>{v.plate ?? '—'}</td>
                      <td className={tdMuted}>{v.type ?? '—'}</td>
                      <td className={tdCls}><Badge active={v.active} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <ToggleBtn action={toggleVehicleActive} id={v.id} active={v.active} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {/* OT table */}
          {tab === 'ot' && (
            filteredOt.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">Sin OTs{search ? ` para "${search}"` : ''}</div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className={thCls}>OT</th>
                    <th className={thCls}>Proyecto</th>
                    <th className={thCls}>Cliente</th>
                    <th className={thCls}>Estatus</th>
                    <th className="py-2.5 px-3 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredOt.map((o) => (
                    <tr key={o.id} className="hover:bg-slate-50 transition-colors">
                      <td className={`${tdCls} font-medium font-mono`}>{o.ot}</td>
                      <td className={tdCls}>{o.proyecto}</td>
                      <td className={tdMuted}>{o.cliente ?? '—'}</td>
                      <td className={tdCls}><Badge active={o.activo} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <ToggleBtn action={toggleOtCatalogoActive} id={o.id} active={o.activo} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}

          {/* Medios de pago table */}
          {tab === 'mediosPago' && (
            filteredMedios.length === 0 ? (
              <div className="py-16 text-center text-sm text-slate-400">Sin medios de pago{search ? ` para "${search}"` : ''}</div>
            ) : (
              <table className="w-full border-collapse">
                <thead>
                  <tr className="bg-slate-50 border-b border-slate-200">
                    <th className={thCls}>Nombre</th>
                    <th className={thCls}>Estatus</th>
                    <th className="py-2.5 px-3 w-24"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredMedios.map((m) => (
                    <tr key={m.id} className="hover:bg-slate-50 transition-colors">
                      <td className={`${tdCls} font-medium`}>{m.nombre}</td>
                      <td className={tdCls}><Badge active={m.activo} /></td>
                      <td className="py-2.5 px-3 text-right">
                        <ToggleBtn action={toggleMedioPagoActive} id={m.id} active={m.activo} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )
          )}
        </div>
      </div>
    </div>
  );
}
