/**
 * ReporteVentas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pestaña «Ventas» de Reportes: un día o un mes, con sus
 *            cifras, las ventas por hora (día) o por día (mes) y qué
 *            productos se vendieron.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) ver cuánto se vendió en
 *            el día, qué se vende y cómo va el mes, aparte de lo del
 *            contador. Tiene sus estados de carga, vacío y error.
 *
 * DEPENDE DE: hooks/useReporteVentas.ts, lib/reporteVentas.ts, lib/barras.ts,
 *             components/erp/GraficaBarras.tsx, components/erp/panel/BarrasDelMes.tsx
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { EsqueletoLista } from '@/components/erp/EsqueletoLista';
import { Button } from '@/components/ui/Button';
import { useReporteVentas } from '@/hooks/useReporteVentas';
import { FRANJAS_DIA, mayorBarra } from '@/lib/barras';
import { formatCurrency } from '@/lib/formatCurrency';
import { horaTexto, type Periodo, type ReporteVentas as Reporte } from '@/lib/reporteVentas';
import { GraficaBarras } from '../../GraficaBarras';
import { BarrasDelMes } from '../../panel/BarrasDelMes';
import { CifrasVentas } from './CifrasVentas';
import { EncabezadoVentas } from './EncabezadoVentas';
import { ProductosVendidos } from './ProductosVendidos';

const TARJETA = 'flex flex-col gap-2 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line md:p-5 print:shadow-none print:ring-black/20';

function PorHora({ r }: { r: Reporte }) {
  const mejor = mayorBarra(r.por_hora);
  const fin = mejor ? `Más ventas: de ${horaTexto(mejor.hora)} a ${horaTexto((mejor.hora + 1) % FRANJAS_DIA)}` : 'Sin ventas';
  const valores = r.por_hora.map((h) => ({
    clave: String(h.hora), total: h.total, resaltada: h.hora === mejor?.hora,
    titulo: `${horaTexto(h.hora)}: ${formatCurrency(h.total)}`,
  }));
  return (
    <section className={TARJETA}>
      <h3 className="text-sm font-semibold text-dark">Ventas por hora</h3>
      <GraficaBarras valores={valores} franjas={FRANJAS_DIA} alto="alto" inicio="12 a. m." fin={fin}
        descripcion={`Ventas por hora del día. ${fin}.`} />
    </section>
  );
}

function PorDia({ r, hoy }: { r: Reporte; hoy: string }) {
  return (
    <section className={TARJETA}>
      <h3 className="text-sm font-semibold text-dark">Ventas por día</h3>
      <BarrasDelMes dias={r.por_dia} hoy={hoy} alto="alto" />
    </section>
  );
}

export function ReporteVentas({ companyId, inicial }: { companyId: string; inicial?: Periodo | null }) {
  const rep = useReporteVentas(companyId, inicial);
  const r = rep.data;
  return (
    <div className="flex flex-col gap-4">
      <EncabezadoVentas periodo={rep.periodo} hoy={rep.hoy} esActual={rep.esActual}
        onModo={rep.cambiarModo} onAnterior={rep.anterior} onSiguiente={rep.siguiente} />
      {rep.error && (
        <div role="alert" className="flex flex-col items-center gap-3 rounded-card bg-gold-soft px-6 py-8 text-center text-gold-ink">
          <p className="font-semibold">No fue posible cargar las ventas.</p>
          <p className="text-sm font-normal">{rep.error}</p>
          <Button variant="soft" onClick={rep.recargar}>Reintentar</Button>
        </div>
      )}
      {!rep.error && rep.isLoading && <EsqueletoLista />}
      {!rep.error && !rep.isLoading && r && (
        <>
          <CifrasVentas r={r} />
          {rep.periodo.modo === 'dia' ? <PorHora r={r} /> : <PorDia r={r} hoy={rep.hoy} />}
          <ProductosVendidos productos={r.productos} />
        </>
      )}
    </div>
  );
}
