import Link from 'next/link';

import { formatInteger } from '@/shared/utils/number';
import type {
  CedisCriticalityRow,
  FixedTechnicianRecommendation,
  NivelCriticidad,
  OperationalOverview,
  TechnicianLoadRow,
  VehicleIncidentRow,
} from '@/server/analytics/operational-intelligence';

import { DashboardSectionHeading } from './dashboard-section-heading';

interface Props {
  overview: OperationalOverview;
  criticalCedis: CedisCriticalityRow[];
  technicianLoad: TechnicianLoadRow[];
  vehicleIncidents: VehicleIncidentRow[];
  recommendations: FixedTechnicianRecommendation[];
  year: number;
}

// ── Nivel badge ───────────────────────────────────────────────────────────────

const nivelStyle: Record<NivelCriticidad, string> = {
  'Crítico': 'bg-red-100 text-red-700',
  'Alto':    'bg-orange-100 text-orange-700',
  'Medio':   'bg-yellow-100 text-yellow-700',
  'Bajo':    'bg-emerald-100 text-emerald-700',
};

function NivelBadge({ nivel }: { nivel: NivelCriticidad }) {
  return (
    <span className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold ${nivelStyle[nivel]}`}>
      {nivel}
    </span>
  );
}

// ── Score bar ─────────────────────────────────────────────────────────────────

const scoreBarColor: Record<NivelCriticidad, string> = {
  'Crítico': 'bg-red-500',
  'Alto':    'bg-orange-400',
  'Medio':   'bg-yellow-400',
  'Bajo':    'bg-emerald-400',
};

function ScoreBar({ score, nivel }: { score: number; nivel: NivelCriticidad }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-1.5 w-16 overflow-hidden rounded-full bg-slate-200/80">
        <div
          className={`h-full rounded-full ${scoreBarColor[nivel]}`}
          style={{ width: `${Math.min(score, 100)}%` }}
        />
      </div>
      <span className="text-xs tabular-nums text-gray-500">{score}</span>
    </div>
  );
}

// ── Nav link ─────────────────────────────────────────────────────────────────

function NavLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <a
      href={href}
      className="inline-flex items-center gap-1 text-[10px] text-indigo-600 hover:text-indigo-700 hover:underline transition-colors duration-150 cursor-pointer"
    >
      {children}
      <svg className="h-2.5 w-2.5 flex-shrink-0" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.5">
        <path d="M2 10L10 2M10 2H4M10 2v6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    </a>
  );
}

// ── Bloques abiertos ──────────────────────────────────────────────────────────

function SubHeading({ title, caption }: { title: string; caption?: string }) {
  return (
    <div className="mb-2.5">
      <h3 className="font-heading text-[11px] font-semibold uppercase tracking-[1.2px] text-slate-600">
        {title}
      </h3>
      {caption && <p className="mt-0.5 text-[11px] text-slate-500">{caption}</p>}
    </div>
  );
}

// Estilo compartido de las tablas abiertas: reglas horizontales, sin card.
const TH_OPEN = 'py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-500';
const THEAD_OPEN = 'border-y border-slate-300/60';
const TBODY_OPEN = 'divide-y divide-slate-200/70';

// ── Main component ────────────────────────────────────────────────────────────
// Las señales "Requiere atención" viven en la zona de mando
// (dashboard-command-block.tsx); esta sección conserva recomendaciones
// (acciones sugeridas) y rankings (criticidad comparativa) como ledger abierto.

export function DashboardIntelligenceSection({ overview, criticalCedis, technicianLoad, vehicleIncidents, recommendations, year }: Props) {
  const noData = overview.totalServicios === 0;

  // Métricas del periodo en el heading: contexto, no navegación. El drill-through
  // de estas vistas vive en la zona de mando, la cinta y las tablas.
  const statsLine = noData ? undefined : (
    <>
      <span className="font-semibold text-slate-700">{formatInteger(overview.totalServicios)}</span> servicios
      {' · '}
      <span className="font-semibold text-slate-700">{formatInteger(overview.correctivos)}</span> correctivos
      {' · '}
      <span className="font-semibold text-violet-700">{formatInteger(overview.preventivos)}</span> preventivos
      {' · '}
      <span className="font-semibold text-blue-700">{formatInteger(overview.instalaciones)}</span> instalaciones
      {' · '}
      <span className="font-semibold text-slate-700">{formatInteger(overview.reincidenciasCount)}</span> reincidencias
      {' · '}
      <span className="font-semibold text-slate-700">{formatInteger(overview.placasUnicas)}</span> placas únicas
    </>
  );

  return (
    <section className="mt-12">
      <DashboardSectionHeading
        title={`Inteligencia operativa ${year}`}
        description={<>Cruce de mantenimientos, instalaciones, CEDIS y técnicos. Reincidencia = placa&nbsp;+&nbsp;CEDIS con más de 1 servicio.</>}
        stats={statsLine}
      />

      {noData ? (
        <p className="text-xs text-slate-500">Sin datos para calcular inteligencia operativa en {year}.</p>
      ) : (
        <>
          {/* ── Acciones sugeridas ────────────────────────────────────────── */}
          {recommendations.length > 0 && (
            <div className="mb-9">
              <SubHeading
                title="Recomendación: técnico fijo por CEDIS"
                caption="Acciones sugeridas · CEDIS de carga Alta o Crítica sin técnico base asignado en el catálogo"
              />
              <div className="overflow-x-auto">
                <table className="w-full min-w-[560px]" aria-label={`CEDIS de carga alta o crítica sin técnico fijo asignado, ${year}`}>
                  <thead>
                    <tr className={THEAD_OPEN}>
                      <th scope="col" className={`pr-4 text-left ${TH_OPEN}`}>CEDIS</th>
                      <th scope="col" className={`px-3 text-center ${TH_OPEN}`}>Nivel</th>
                      <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Servicios</th>
                      <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Correctivos</th>
                      <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Reincidencias</th>
                      <th scope="col" className={`pl-3 text-right ${TH_OPEN}`}>Score</th>
                    </tr>
                  </thead>
                  <tbody className={TBODY_OPEN}>
                    {recommendations.map((r) => {
                      const recoParams = new URLSearchParams({ cedis: r.cedis, year: String(year) });
                      return (
                      <tr key={r.cedis} className="cursor-pointer hover:bg-indigo-50/40 transition-colors duration-150">
                        <td className="max-w-[220px] py-2.5 pr-4">
                          <Link
                            href={`/mantenimientos?${recoParams.toString()}`}
                            aria-label={`Ver mantenimientos de ${r.cedis}`}
                            className="group block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                          >
                            <p className="truncate text-xs font-medium text-brand-text group-hover:text-blue-700 transition-colors duration-150" title={r.cedis}>{r.cedis}</p>
                            <p className="text-[10px] text-slate-500 group-hover:text-slate-600 transition-colors duration-150">Ver mantenimientos →</p>
                          </Link>
                        </td>
                        <td className="px-3 py-2.5 text-center"><NivelBadge nivel={r.nivel} /></td>
                        <td className="px-3 py-2.5 text-right text-xs tabular-nums text-slate-500">{formatInteger(r.totalServices)}</td>
                        <td className="px-3 py-2.5 text-right text-xs tabular-nums text-red-600 font-medium">{formatInteger(r.correctivos)}</td>
                        <td className="px-3 py-2.5 text-right text-xs tabular-nums text-amber-700 font-medium">{formatInteger(r.reincidencias)}</td>
                        <td className="py-2.5 pl-3 text-right"><ScoreBar score={r.score} nivel={r.nivel} /></td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ── Criticidad comparativa ────────────────────────────────────── */}
          <div className="mb-10 lg:max-w-4xl">
            <SubHeading
              title="Ranking CEDIS por criticidad"
              caption="Criticidad comparativa · score: correctivos 40% · reincidencias 35% · carga 25%"
            />
            <div className="overflow-x-auto">
              <table className="w-full min-w-[400px]" aria-label={`Ranking de CEDIS por criticidad, ${year}`}>
                <thead>
                  <tr className={THEAD_OPEN}>
                    <th scope="col" className={`pr-4 text-left ${TH_OPEN}`}>CEDIS</th>
                    <th scope="col" className={`px-3 text-center ${TH_OPEN}`}>Nivel</th>
                    <th scope="col" className={`px-3 text-right ${TH_OPEN}`}>Svc</th>
                    <th scope="col" className={`pl-3 text-right ${TH_OPEN}`}>Score</th>
                  </tr>
                </thead>
                <tbody className={TBODY_OPEN}>
                  {criticalCedis.slice(0, 10).map((row) => {
                    const cedisParams = new URLSearchParams({ cedis: row.cedis, year: String(year) });
                    return (
                    <tr key={row.cedis} className="cursor-pointer transition-colors duration-150 hover:bg-indigo-50/40">
                      <td className="max-w-[220px] py-2 pr-4">
                        <Link
                          href={`/mantenimientos?${cedisParams.toString()}`}
                          aria-label={`Ver mantenimientos de ${row.cedis}`}
                          className="group block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                        >
                          <p className="truncate text-xs text-slate-700 group-hover:text-blue-700 transition-colors duration-150" title={row.cedis}>{row.cedis}</p>
                          <p className="text-[10px] text-slate-500 group-hover:text-slate-600 transition-colors duration-150">Ver registros →</p>
                        </Link>
                      </td>
                      <td className="px-3 py-2 text-center"><NivelBadge nivel={row.nivel} /></td>
                      <td className="px-3 py-2 text-right text-xs tabular-nums text-slate-500">{formatInteger(row.totalServices)}</td>
                      <td className="py-2 pl-3"><ScoreBar score={row.score} nivel={row.nivel} /></td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* ── Unidades y técnicos ───────────────────────────────────────── */}
          <div>
            <SubHeading
              title="Actividad por unidad y técnico"
              caption="Vehículos con más correctivos del año y carga de asignaciones en Planeación"
            />
            <div className="grid grid-cols-1 gap-x-14 gap-y-7 lg:grid-cols-2">

              {/* Vehicle incidents */}
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Vehículos con más correctivos · Top 10 · {year}
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[360px]" aria-label={`Vehículos con más correctivos en ${year}`}>
                    <thead>
                      <tr className={THEAD_OPEN}>
                        <th scope="col" className={`pr-4 text-left ${TH_OPEN}`}>Placa</th>
                        <th scope="col" className={`px-3 text-left ${TH_OPEN}`}>CEDIS frecuente</th>
                        <th scope="col" className={`pl-3 text-right ${TH_OPEN}`}>Correctivos</th>
                      </tr>
                    </thead>
                    <tbody className={TBODY_OPEN}>
                      {vehicleIncidents.length === 0 ? (
                        <tr><td colSpan={3} className="py-8 text-center text-xs text-slate-500">Sin correctivos en {year}</td></tr>
                      ) : vehicleIncidents.map((row) => {
                        const vehicleParams = new URLSearchParams({ placa: row.placa, year: String(year), tipo: 'correctivo' });
                        return (
                        <tr key={row.placa} className="cursor-pointer transition-colors duration-150 hover:bg-indigo-50/40">
                          <td className="py-2 pr-4">
                            <Link
                              href={`/mantenimientos?${vehicleParams.toString()}`}
                              aria-label={`Ver correctivos de ${row.placa}`}
                              className="group block rounded focus:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-1"
                            >
                              <p className="text-xs font-medium text-brand-text group-hover:text-blue-700 transition-colors duration-150">{row.placa}</p>
                              <p className="text-[10px] text-slate-500 group-hover:text-slate-600 transition-colors duration-150">Ver correctivos →</p>
                            </Link>
                          </td>
                          <td className="max-w-[140px] truncate px-3 py-2 text-xs text-gray-500" title={row.cedis}>{row.cedis}</td>
                          <td className="py-2 pl-3 text-right text-xs font-medium tabular-nums text-red-600">{formatInteger(row.correctivos)}</td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Technician load */}
              <div>
                <p className="mb-1.5 text-[10px] font-semibold uppercase tracking-wide text-slate-500">
                  Carga por técnico · Asignaciones en Planeación · todos los años
                </p>
                <div className="overflow-x-auto">
                  <table className="w-full" aria-label="Asignaciones de planeación por técnico, todos los años">
                    <thead>
                      <tr className={THEAD_OPEN}>
                        <th scope="col" className={`pr-4 text-left ${TH_OPEN}`}>Responsable</th>
                        <th scope="col" className={`pl-3 text-right ${TH_OPEN}`}>Asignaciones</th>
                      </tr>
                    </thead>
                    <tbody className={TBODY_OPEN}>
                      {technicianLoad.length === 0 ? (
                        <tr><td colSpan={2} className="py-8 text-center text-xs text-slate-500">Sin datos de planeación</td></tr>
                      ) : technicianLoad.map((row) => {
                        const techParams = new URLSearchParams({ responsable: row.responsable });
                        return (
                        <tr key={row.responsable} className="transition-colors duration-150 hover:bg-indigo-50/40">
                          <td className="max-w-[220px] py-2 pr-4">
                            <p className="truncate text-xs text-slate-700" title={row.responsable}>{row.responsable}</p>
                            <NavLink href={`/planeacion?${techParams.toString()}`}>Ver planeación</NavLink>
                          </td>
                          <td className="py-2 pl-3 text-right text-xs font-semibold tabular-nums text-brand-text">{formatInteger(row.assignments)}</td>
                        </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

            </div>
          </div>
        </>
      )}
    </section>
  );
}
