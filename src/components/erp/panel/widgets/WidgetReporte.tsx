/**
 * WidgetReporte.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los reportes de los últimos 30 días como widgets del Dashboard.
 *
 * POR QUÉ EXISTE: El dueño quiere que cada persona agregue a su Dashboard los
 *            reportes que le sirven (28-dic-2026). Usa las mismas piezas que
 *            la pantalla Reportes, para que los números sean los mismos.
 *
 * DEPENDE DE: hooks/useReporteWidget.ts, reportes/negocio/*
 * USADO EN:   ./PintarWidget.tsx (se descarga solo si hay alguno puesto)
 * ---------------------------------------------------------------
 */
'use client';

import { PackageX, TrendingUp } from 'lucide-react';
import { useMonto } from '@/hooks/useMontosOcultos';
import { useReporteWidget } from '@/hooks/useReporteWidget';
import { margenDe, type ReporteNegocio } from '@/lib/reporteNegocio';
import { RUTA_REPORTES_ERP } from '@/lib/routes';
import { WIDGETS, type WidgetPuesto } from '@/lib/widgetsPanel';
import { CategoriasNegocio } from '../../reportes/negocio/CategoriasNegocio';
import { DondeInvertir, Frecuentes, SinVentas } from '../../reportes/negocio/ListasNegocio';
import { MapaHorarios } from '../../reportes/negocio/MapaHorarios';
import { MarcoBloquePanel } from '../MarcoBloquePanel';
import { TarjetaChica } from './TarjetaChica';

function Ganancia({ r }: { r: ReporteNegocio }) {
  const monto = useMonto();
  const margen = margenDe(r);
  const sinCosto = r.productos.some((p) => p.costo === 0 && p.total > 0);
  const detalle = margen === null ? '30 días · sin costos' : sinCosto ? '30 días · hay productos sin costo' : `30 días · margen ${margen} %`;
  return <TarjetaChica titulo="Ganancia" valor={monto(r.total - r.costo)} detalle={detalle} atender={sinCosto} Icon={TrendingUp} href={RUTA_REPORTES_ERP} />;
}

function SinVentasChico({ r }: { r: ReporteNegocio }) {
  const monto = useMonto();
  const detenido = r.sin_venta.reduce((t, p) => t + p.valor, 0);
  const n = r.sin_venta.length;
  return <TarjetaChica titulo="Sin ventas" valor={monto(detenido)} detalle={`30 días · ${n} ${n === 1 ? 'producto' : 'productos'}`} Icon={PackageX} href={`${RUTA_REPORTES_ERP}#sin-ventas`} />;
}

function Contenido({ r, w }: { r: ReporteNegocio; w: WidgetPuesto }) {
  switch (w.clave) {
    case 'rep_ganancia': return <Ganancia r={r} />;
    case 'rep_horarios': return <MarcoBloquePanel titulo="Horarios de venta" detalle="Últimos 30 días" enlace={{ href: `${RUTA_REPORTES_ERP}#horarios` }}><MapaHorarios horarios={r.horarios} /></MarcoBloquePanel>;
    case 'rep_categorias': return <CategoriasNegocio r={r} />;
    case 'rep_invertir': return <DondeInvertir r={r} />;
    case 'rep_sin_ventas': return w.tamano === 'chico' ? <SinVentasChico r={r} /> : <SinVentas r={r} />;
    case 'rep_clientes': return <Frecuentes titulo="Clientes frecuentes" detalle="Cada cuánto le compran" lista={r.clientes} tipo="cliente" />;
    case 'rep_proveedores': return <Frecuentes titulo="Compras a proveedores" detalle="Cada cuánto les compra" lista={r.proveedores} tipo="proveedor" />;
    default: return null;
  }
}

export function WidgetReporte({ companyId, w }: { companyId: string; w: WidgetPuesto }) {
  const { data, error, recargar } = useReporteWidget(companyId);
  if (data) return <Contenido r={data} w={w} />;
  if (!error) return <div role="status" aria-label={`Cargando ${WIDGETS[w.clave].nombre}`} className="h-full min-h-28 animate-pulse rounded-sheet bg-track" />;
  return (
    <MarcoBloquePanel titulo={WIDGETS[w.clave].nombre}>
      <p role="alert" className="text-sm text-muted">No fue posible cargarlo.</p>
      <button type="button" onClick={recargar} className="min-h-11 w-fit text-sm font-semibold text-primary underline-offset-2 hover:underline">Reintentar</button>
    </MarcoBloquePanel>
  );
}
