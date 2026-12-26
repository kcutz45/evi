/**
 * ReporteNegocio.tsx
 *
 * PROPÓSITO:  Reporte para decidir: horarios de mayor venta, categorías, productos con su
 *             margen, dónde invertir, mercadería detenida y frecuencias de compra.
 * POR QUÉ EXISTE: El dueño pidió reportes avanzados que no repitan el Dashboard
 *             (26-dic-2026).
 * DEPENDE DE: hooks/useReporteNegocio.ts, lib/reporteNegocio.ts
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 */
'use client';

import { Clock, Printer, Receipt, TrendingUp, Wallet } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useFormaWidget } from '@/hooks/useFormaWidget';
import { useIrAlAncla } from '@/hooks/useIrAlAncla';
import { useReporteNegocio } from '@/hooks/useReporteNegocio';
import { DIAS_LARGOS } from '@/lib/calendarioPedidos';
import { enPlural } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import { cambio, mapaHorarios, margenDe, RANGOS, type ReporteNegocio as Reporte } from '@/lib/reporteNegocio';
import { horaTexto } from '@/lib/reporteVentas';
import { EsqueletoLista } from '../../EsqueletoLista';
import { EstadoErp } from '../../EstadoErp';
import { Reparto } from '../../graficas/Reparto';
import { MarcoBloquePanel } from '../../panel/MarcoBloquePanel';
import { Segmentado } from '../../Segmentado';
import { TarjetasCifra, type CifraResumen } from '../../TarjetaCifra';
import { DondeInvertir, Frecuentes, SinVentas } from './ListasNegocio';
import { MapaHorarios } from './MapaHorarios';
import { ProductosNegocio } from './ProductosNegocio';

const MAX_CATEGORIAS = 5;

function marca(ahora: number, antes: number): CifraResumen['marca'] {
  const c = cambio(ahora, antes);
  return c === null ? undefined : { texto: `${c >= 0 ? '↑' : '↓'} ${Math.abs(c)}%`, tono: c >= 0 ? 'sube' : 'aviso' };
}

function cifras(r: Reporte): CifraResumen[] {
  const margen = margenDe(r);
  const { mayor } = mapaHorarios(r.horarios);
  const ganancia = r.total - r.costo;
  // Lo vendido sin costo registrado cuenta entero como ganancia: hay que advertirlo.
  const sinCosto = r.productos.some((p) => p.costo === 0 && p.total > 0);
  const promedio = (x: { total: number; ventas: number }) => (x.ventas > 0 ? x.total / x.ventas : 0);
  return [
    { titulo: 'Vendido', valor: formatCurrency(r.total), detalle: 'Comparado con el período anterior', Icon: Wallet, marca: marca(r.total, r.antes.total) },
    { titulo: 'Ganancia', valor: formatCurrency(ganancia), detalle: margen === null ? 'Sin costos registrados' : `Margen de ${margen} %${sinCosto ? ' · Hay productos sin costo' : ''}`, Icon: TrendingUp, marca: marca(ganancia, r.antes.total - r.antes.costo) },
    { titulo: 'Venta promedio', valor: formatCurrency(promedio(r)), detalle: `${r.ventas} ${enPlural(r.ventas, 'venta')}`, Icon: Receipt, marca: marca(promedio(r), promedio(r.antes)) },
    { titulo: 'Mejor horario', valor: mayor ? horaTexto(mayor.hora) : 'Sin ventas', detalle: mayor ? `${DIAS_LARGOS[mayor.dia - 1]}` : 'En este período', Icon: Clock },
  ];
}

function Categorias({ r }: { r: Reporte }) {
  const forma = useFormaWidget('reporte-categorias', ['circulo', 'barras', 'lista']);
  const visibles = r.categorias.slice(0, MAX_CATEGORIAS);
  const partes = visibles.map((c) => {
    const m = margenDe(c);
    return { id: c.categoria, nombre: c.categoria, monto: c.total, detalle: m === null ? 'Sin costo registrado' : `Margen ${m} %` };
  });
  return (
    <MarcoBloquePanel id="categorias" titulo="Categorías que más se venden" detalle={`Las ${MAX_CATEGORIAS} principales`} forma={forma}>
      {partes.length === 0 ? <p className="py-8 text-center text-sm text-muted">No hay ventas en este período.</p> : <Reparto partes={partes} forma={forma.forma} />}
    </MarcoBloquePanel>
  );
}

export function ContenidoNegocio({ r }: { r: Reporte }) {
  useIrAlAncla(true);
  return (
    <>
      <TarjetasCifra etiqueta="Cifras del período" cifras={cifras(r)} />
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <MarcoBloquePanel id="horarios" titulo="Horarios de venta" detalle="Por día y hora"><MapaHorarios horarios={r.horarios} /></MarcoBloquePanel>
        <Categorias r={r} />
      </div>
      <div id="productos"><ProductosNegocio productos={r.productos} /></div>
      <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-2">
        <DondeInvertir r={r} />
        <SinVentas r={r} />
        <Frecuentes titulo="Clientes frecuentes" detalle="Cada cuánto le compran" lista={r.clientes} tipo="cliente" />
        <Frecuentes titulo="Compras a proveedores" detalle="Cada cuánto les compra" lista={r.proveedores} tipo="proveedor" />
      </div>
    </>
  );
}

export function ReporteNegocio({ companyId }: { companyId: string }) {
  const { data, error, isLoading, recargar, dias, setDias } = useReporteNegocio(companyId);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2 print:hidden">
        <Segmentado etiqueta="Período" valor={String(dias)} onCambiar={(v) => setDias(Number(v))} opciones={RANGOS.map((x) => ({ valor: String(x.dias), texto: x.texto }))} />
        <Button variant="soft" className="hidden sm:inline-flex" icon={<Printer size={16} aria-hidden />} onClick={() => window.print()}>Imprimir</Button>
      </div>
      {error ? <EstadoErp tipo="error" titulo="No fue posible cargar el reporte" mensaje={error} onReintentar={recargar} />
        : isLoading || !data ? <EsqueletoLista /> : <ContenidoNegocio r={data} />}
    </div>
  );
}
