import type { DashboardExecutiveSummary } from '@/features/dashboard/utils/dashboard-helpers';
import { formatInteger } from '@/shared/utils/number';

import { DashboardKpiBand, type KpiBandItem } from './dashboard-kpi-band';
import { DashboardSectionHeading } from './dashboard-section-heading';

interface DashboardExecutiveSummaryProps {
  summary: DashboardExecutiveSummary;
}

function capitalize(value: string): string {
  return value.charAt(0).toUpperCase() + value.slice(1);
}

export function DashboardExecutiveSummarySection({
  summary,
}: DashboardExecutiveSummaryProps) {
  const {
    totalPrevYtd,
    totalCurrYtd,
    deltaPctYtd,
    peakPrev,
    peakCurr,
    avgPrevYtd,
    avgCurrYtd,
    prevYearFullTotal,
    comparableMonthName,
    prevYear,
    currYear,
  } = summary;

  const items: KpiBandItem[] = [
    {
      label: `Total YTD ${prevYear}`,
      value: formatInteger(totalPrevYtd),
      sub: prevYearFullTotal !== totalPrevYtd
        ? `Año completo: ${formatInteger(prevYearFullTotal)}`
        : `Mismo corte de mes`,
    },
    {
      label: `Total YTD ${currYear}`,
      value: formatInteger(totalCurrYtd),
      sub: comparableMonthName ? `Hasta ${comparableMonthName}` : `Año ${currYear}`,
    },
    deltaPctYtd === null
      ? {
          label: 'Variación YTD',
          value: '—',
          sub: `Sin datos YTD ${prevYear}`,
        }
      : {
          label: 'Variación YTD',
          value: `${deltaPctYtd >= 0 ? '+' : ''}${deltaPctYtd.toFixed(1)}%`,
          sub: `vs ${prevYear} YTD`,
          tone: deltaPctYtd >= 0 ? 'emerald' : 'red',
        },
    {
      label: `Mes pico ${prevYear}`,
      value: peakPrev?.mesNombre ? capitalize(peakPrev.mesNombre) : '—',
      sub: peakPrev ? `${formatInteger(peakPrev.total)} servicios` : 'Sin datos',
    },
    {
      label: `Mes pico ${currYear}`,
      value: peakCurr?.mesNombre ? capitalize(peakCurr.mesNombre) : '—',
      sub: peakCurr ? `${formatInteger(peakCurr.total)} servicios` : 'Sin datos',
    },
    {
      label: 'Promedio mensual',
      value: formatInteger(avgCurrYtd),
      sub: `vs ${formatInteger(avgPrevYtd)} en ${prevYear}`,
    },
  ];

  return (
    <section className="mt-12">
      <DashboardSectionHeading
        title={`Resumen ejecutivo · ${prevYear} vs ${currYear} YTD`}
        description={
          comparableMonthName
            ? <>Comparación YTD hasta <span className="font-medium capitalize">{comparableMonthName}</span>, mismo corte de mes en ambos años</>
            : 'Sin datos disponibles del año actual para calcular YTD.'
        }
      />
      <DashboardKpiBand items={items} />
    </section>
  );
}
