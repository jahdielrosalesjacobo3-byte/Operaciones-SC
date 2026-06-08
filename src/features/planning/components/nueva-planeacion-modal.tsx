'use client';

import { useRef, useState, useTransition } from 'react';

import { PLANNING_STATUS_OPTIONS } from '@/features/planning/constants/planning-status';
import { PLANNING_SERVICE_TYPES, tipoRequiresVehicle } from '@/features/planning/constants/service-types';
import { createPlanning } from '@/server/planning/actions';

interface TechnicianOption {
  id: number;
  name: string;
}

interface CedisOption {
  id: number;
  name: string;
  municipality: string | null;
  state: string | null;
}

interface VehicleOption {
  id: number;
  name: string;
  plate: string | null;
}

const inputClassName =
  'w-full rounded-md border border-slate-300 bg-white px-3 py-1.5 text-sm transition-colors focus:border-blue-500 focus:outline-none focus:ring-1 focus:ring-blue-500';

const readonlyClassName =
  'w-full cursor-default rounded-md border border-slate-200 bg-slate-50 px-3 py-1.5 text-sm text-slate-500';

const MAX_TECHNICIANS = 4;
const MAX_UNITS = 4;

interface NuevaPlaneacionModalProps {
  variant?: 'primary' | 'compact';
  technicians: TechnicianOption[];
  cedisList: CedisOption[];
  vehicles: VehicleOption[];
  nextOds?: string;
}

export function NuevaPlaneacionModal({
  variant = 'primary',
  technicians,
  cedisList,
  vehicles,
  nextOds = '',
}: NuevaPlaneacionModalProps) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const formRef = useRef<HTMLFormElement>(null);
  const [isPending, startTransition] = useTransition();

  const [tipo, setTipo] = useState('');
  const [selectedCedis, setSelectedCedis] = useState('');
  const [techs, setTechs] = useState<string[]>(['']);
  const [units, setUnits] = useState<string[]>(['']);

  const cedisEntry = cedisList.find((item) => item.name === selectedCedis);
  const showVehicle = tipoRequiresVehicle(tipo);

  function reset() {
    formRef.current?.reset();
    setTipo('');
    setSelectedCedis('');
    setTechs(['']);
    setUnits(['']);
  }

  function open() {
    dialogRef.current?.showModal();
  }

  function close() {
    dialogRef.current?.close();
    reset();
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);

    // La actividad la define el tipo de servicio (no hay captura libre).
    formData.set('actividad', tipo);

    const chosenTechs = techs.filter(Boolean);
    formData.set('responsable', chosenTechs[0] ?? '');
    formData.set('apoyo', chosenTechs.slice(1).join(' / '));

    // El vehículo solo se guarda para mantenimientos; admite múltiples unidades.
    const chosenUnits = showVehicle ? units.filter(Boolean) : [];
    formData.set('vehiculo', chosenUnits.join(' / '));

    startTransition(async () => {
      await createPlanning(formData);
      close();
    });
  }

  // ── Técnicos dinámicos ──
  function setTechAt(index: number, value: string) {
    setTechs((prev) => prev.map((t, i) => (i === index ? value : t)));
  }
  function addTech() {
    setTechs((prev) => (prev.length < MAX_TECHNICIANS ? [...prev, ''] : prev));
  }
  function removeTech(index: number) {
    setTechs((prev) => prev.filter((_, i) => i !== index));
  }
  function techOptionsFor(index: number) {
    const chosen = new Set(techs.filter((_, i) => i !== index).filter(Boolean));
    return technicians.filter((t) => !chosen.has(t.name));
  }

  // ── Unidades dinámicas ──
  function setUnitAt(index: number, value: string) {
    setUnits((prev) => prev.map((u, i) => (i === index ? value : u)));
  }
  function addUnit() {
    setUnits((prev) => (prev.length < MAX_UNITS ? [...prev, ''] : prev));
  }
  function removeUnit(index: number) {
    setUnits((prev) => prev.filter((_, i) => i !== index));
  }
  function unitOptionsFor(index: number) {
    const chosen = new Set(units.filter((_, i) => i !== index).filter(Boolean));
    return vehicles.filter((v) => !chosen.has(v.plate ?? v.name));
  }

  const triggerClassName =
    variant === 'compact'
      ? 'inline-flex h-[34px] cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-[#2563EB] px-3.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700'
      : 'inline-flex h-8 cursor-pointer items-center gap-1 whitespace-nowrap rounded-md bg-[#2563EB] px-4 text-xs font-semibold text-white transition-colors hover:bg-blue-700';

  return (
    <>
      <button type="button" onClick={open} className={triggerClassName}>
        {variant === 'compact' ? '+ Agregar fila' : '+ Nueva planeación'}
      </button>

      <dialog
        ref={dialogRef}
        className="max-h-[85vh] w-[640px] max-w-[95vw] overflow-hidden rounded-xl border border-slate-200 bg-white p-0 shadow-2xl"
        onClick={(event) => {
          if (event.target === event.currentTarget) {
            close();
          }
        }}
      >
        <form ref={formRef} onSubmit={handleSubmit} className="flex max-h-[85vh] flex-col">
          <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-6 py-4">
            <h2 className="text-base font-semibold text-slate-900">
              Nueva planeación
            </h2>
            <button
              type="button"
              onClick={close}
              className="flex h-7 w-7 items-center justify-center rounded text-base leading-none text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              ×
            </button>
          </div>

          <div className="min-h-0 flex-1 space-y-5 overflow-y-auto px-6 py-5">

            {/* ── Servicio ── */}
            <section>
              <SectionTitle>Servicio</SectionTitle>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Field label="Tipo de servicio">
                  <select
                    value={tipo}
                    onChange={(event) => setTipo(event.target.value)}
                    className={inputClassName}
                    required
                  >
                    <option value="">Seleccionar tipo...</option>
                    {PLANNING_SERVICE_TYPES.map((option) => (
                      <option key={option} value={option}>
                        {option}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="Estatus">
                  <select name="status" defaultValue="PENDIENTE" className={inputClassName}>
                    {PLANNING_STATUS_OPTIONS.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </Field>

                <Field label="ODS" hint="Sugerida (siguiente secuencial)">
                  <input
                    name="numOds"
                    type="text"
                    defaultValue={nextOds}
                    placeholder="Ej. ODS-1042"
                    className={inputClassName}
                  />
                </Field>

                <Field label="Prioridad">
                  <select name="prioridad" defaultValue="" className={inputClassName}>
                    <option value="">Sin definir</option>
                    <option value="Alta">Alta</option>
                    <option value="Media">Media</option>
                    <option value="Baja">Baja</option>
                  </select>
                </Field>
              </div>
            </section>

            {/* ── Ubicación ── */}
            <section>
              <SectionTitle>Ubicación</SectionTitle>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <div className="col-span-2">
                  <Field label="CEDIS">
                    <select
                      name="cedis"
                      value={selectedCedis}
                      onChange={(event) => setSelectedCedis(event.target.value)}
                      className={inputClassName}
                    >
                      <option value="">Seleccionar CEDIS...</option>
                      {cedisList.map((item) => (
                        <option key={item.id} value={item.name}>
                          {item.name}
                        </option>
                      ))}
                    </select>
                  </Field>
                </div>

                <Field label="Ciudad" hint="Se llena con el CEDIS">
                  <input
                    name="ciudad"
                    type="text"
                    value={cedisEntry?.municipality ?? ''}
                    readOnly
                    placeholder="—"
                    className={readonlyClassName}
                  />
                </Field>

                <Field label="Estado" hint="Se llena con el CEDIS">
                  <input
                    name="estado"
                    type="text"
                    value={cedisEntry?.state ?? ''}
                    readOnly
                    placeholder="—"
                    className={readonlyClassName}
                  />
                </Field>
              </div>
            </section>

            {/* ── Programación ── */}
            <section>
              <SectionTitle>Programación</SectionTitle>
              <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                <Field label="Semana">
                  <input name="semana" type="text" placeholder="Ej. S-21" className={inputClassName} />
                </Field>
                <Field label="Fecha planeada">
                  <input name="fechaPlaneada" type="date" className={inputClassName} />
                </Field>
              </div>
            </section>

            {/* ── Recursos ── */}
            <section>
              <SectionTitle>Recursos</SectionTitle>
              <div className="space-y-3">
                {/* Técnicos */}
                <div className="grid grid-cols-2 gap-x-4 gap-y-3">
                  {techs.map((value, index) => (
                    <Field key={index} label={`Técnico ${index + 1}`}>
                      <div className="flex items-center gap-1.5">
                        <select
                          value={value}
                          onChange={(event) => setTechAt(index, event.target.value)}
                          className={inputClassName}
                        >
                          <option value="">
                            {index === 0 ? 'Seleccionar técnico...' : 'Sin técnico adicional'}
                          </option>
                          {techOptionsFor(index).map((item) => (
                            <option key={item.id} value={item.name}>
                              {item.name}
                            </option>
                          ))}
                        </select>
                        {index > 0 && (
                          <button
                            type="button"
                            onClick={() => removeTech(index)}
                            aria-label={`Quitar técnico ${index + 1}`}
                            className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                          >
                            ×
                          </button>
                        )}
                      </div>
                    </Field>
                  ))}
                </div>
                {techs.length < MAX_TECHNICIANS && (
                  <button
                    type="button"
                    onClick={addTech}
                    className="w-fit rounded-md border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                  >
                    + Técnico
                  </button>
                )}

                {/* Vehículo(s) — solo mantenimientos */}
                {showVehicle && (
                  <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3">
                    <p className="mb-2 text-xs font-medium text-slate-600">
                      Unidad(es) {vehicles.length === 0 && <span className="text-slate-400">· sin catálogo</span>}
                    </p>
                    <div className="space-y-2">
                      {units.map((value, index) => (
                        <div key={index} className="flex items-center gap-1.5">
                          {vehicles.length > 0 ? (
                            <select
                              value={value}
                              onChange={(event) => setUnitAt(index, event.target.value)}
                              className={inputClassName}
                            >
                              <option value="">Sin vehículo</option>
                              {unitOptionsFor(index).map((item) => (
                                <option key={item.id} value={item.plate ?? item.name}>
                                  {item.name}
                                  {item.plate ? ` · ${item.plate}` : ''}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              type="text"
                              value={value}
                              onChange={(event) => setUnitAt(index, event.target.value)}
                              placeholder="Ej. XAB-123"
                              className={inputClassName}
                            />
                          )}
                          {index > 0 && (
                            <button
                              type="button"
                              onClick={() => removeUnit(index)}
                              aria-label={`Quitar unidad ${index + 1}`}
                              className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                            >
                              ×
                            </button>
                          )}
                        </div>
                      ))}
                    </div>
                    {units.length < MAX_UNITS && (
                      <button
                        type="button"
                        onClick={addUnit}
                        className="mt-2 w-fit rounded-md border border-blue-300 px-3 py-1.5 text-xs font-medium text-blue-600 transition-colors hover:bg-blue-50"
                      >
                        + Unidad
                      </button>
                    )}
                  </div>
                )}

                {/* Materiales — en desarrollo */}
                <Field
                  label="Materiales"
                  hint="Se conectará con el catálogo de costos por servicio"
                >
                  <div className="flex items-center justify-between rounded-md border border-dashed border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-400">
                    <span>Lista de materiales</span>
                    <span className="rounded-full bg-slate-200 px-2 py-0.5 text-[11px] font-medium text-slate-500">
                      En desarrollo
                    </span>
                  </div>
                </Field>
              </div>
            </section>

            {/* ── Notas ── */}
            <section>
              <SectionTitle>Notas</SectionTitle>
              <textarea
                name="observaciones"
                rows={3}
                placeholder="Notas adicionales sobre esta planeación..."
                className={`${inputClassName} resize-none`}
              />
            </section>
          </div>

          <div className="flex shrink-0 items-center justify-end gap-3 rounded-b-xl border-t border-slate-200 bg-slate-50 px-6 py-4">
            <button
              type="button"
              onClick={close}
              className="px-4 py-1.5 text-sm text-slate-500 transition-colors hover:text-slate-800"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={isPending}
              className="rounded-md bg-[#2563EB] px-4 py-1.5 text-sm font-semibold text-white transition-colors hover:bg-blue-700 disabled:opacity-50"
            >
              {isPending ? 'Guardando…' : 'Guardar planeación'}
            </button>
          </div>
        </form>
      </dialog>
    </>
  );
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
      {children}
    </p>
  );
}

interface FieldProps {
  label: string;
  hint?: string;
  children: React.ReactNode;
}

function Field({ label, hint, children }: FieldProps) {
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2">
        <label className="block text-xs font-medium text-slate-600">{label}</label>
        {hint && <span className="text-[10px] text-slate-400">{hint}</span>}
      </div>
      {children}
    </div>
  );
}
