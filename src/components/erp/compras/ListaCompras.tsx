/**
 * ListaCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Compras: a la izquierda la lista compacta de
 *            entregas (filtro todas / falta registrar / registradas) y a
 *            la derecha el panel con Nueva compra, resumen y accesos.
 *
 * POR QUÉ EXISTE: Ronda 15 (punto 83): las entregas eran tarjetas
 *            sueltas con mucho aire. Ahora van en tabla dividida densa y
 *            se corrige el desbordamiento horizontal del panel en 375 px.
 *
 * DEPENDE DE: lib/resumenRecepciones.ts, inicio/PanelCompras.tsx
 * USADO EN:   app/(erp)/compras/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight, Search, Truck } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { cn } from '@/lib/cn';
import { APP_TIME_ZONE } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { filtrarRecepciones, resumenRecepciones, type FiltroRecepciones } from '@/lib/resumenRecepciones';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import { CifraTabla } from '../CifraTabla';
import { EsqueletoLista } from '../EsqueletoLista';
import { VacioErp } from '../VacioErp';
import { enCascada } from '../movimiento';
import { Segmentado } from '../Segmentado';
import { PanelCompras } from './inicio/PanelCompras';

interface ListaComprasProps {
  recepciones: Recepcion[];
  proveedores: number;
  isLoading: boolean;
  error: string | null;
  puedeComprar: boolean;
  puedeRecibir: boolean;
  puedeFacturar: boolean;
}

const FECHA = new Intl.DateTimeFormat('es-GT', { timeZone: APP_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' });
const COLUMNAS = 'md:grid-cols-[minmax(0,1.6fr)_minmax(6.5rem,0.9fr)_minmax(5.5rem,auto)_minmax(7.5rem,auto)]';
const ESTADO = 'inline-flex w-fit items-center whitespace-nowrap rounded-full px-2 py-0.5 text-xs font-medium md:justify-self-end';

// «Falta registrar» lleva directo a registrar la compra, con la recepción ya elegida.
function Estado({ r, puedeFacturar }: { r: Recepcion; puedeFacturar: boolean }) {
  if (r.facturada) return <span className={cn(ESTADO, 'bg-mint-soft text-mint-ink dark:text-mint-dark')}>Registrada</span>;
  if (!puedeFacturar) return <span className={cn(ESTADO, 'bg-gold-soft text-gold-ink')}>Falta registrar</span>;
  return (
    <Link
      href={`${RUTA_NUEVA_FACTURA}?recepcion=${r.id}`}
      title="Registrar la compra con su factura o recibo"
      className={cn(ESTADO, 'min-h-11 gap-0.5 bg-gold-soft text-gold-ink ring-1 ring-gold hover:ring-gold-dark lg:min-h-0')}
    >
      Falta registrar <ChevronRight size={14} aria-hidden />
    </Link>
  );
}

function Fila({ r, puedeFacturar, className }: { r: Recepcion; puedeFacturar: boolean; className: string }) {
  return (
    <li className={cn('px-3 py-2 transition-colors hover:bg-light/50 md:px-3.5 md:py-2', className)}>
      <div className={cn('hidden items-center gap-x-3 md:grid', COLUMNAS)}>
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-dark">{r.proveedor}</p>
          <p className="truncate text-xs font-normal text-muted">{r.numero} · {r.lineas} producto{r.lineas === 1 ? '' : 's'}</p>
        </div>
        <p className="whitespace-nowrap text-xs font-normal text-muted">
          {FECHA.format(new Date(r.fecha))}
          <span className="block truncate">{r.ubicacion}</span>
        </p>
        <div className="text-sm font-semibold text-dark"><CifraTabla monto={r.valor} /></div>
        <Estado r={r} puedeFacturar={puedeFacturar} />
      </div>
      <div className="flex flex-col gap-0.5 md:hidden">
        <div className="flex items-baseline justify-between gap-2">
          <p className="min-w-0 truncate text-sm font-semibold text-dark">{r.proveedor}</p>
          <p className="tabular flex-none whitespace-nowrap text-sm font-semibold text-dark">{formatCurrency(r.valor)}</p>
        </div>
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="min-w-0 truncate text-xs text-muted">{r.numero} · {r.lineas} prod. · {FECHA.format(new Date(r.fecha))} · {r.ubicacion}</p>
          <Estado r={r} puedeFacturar={puedeFacturar} />
        </div>
      </div>
    </li>
  );
}

function Tabla({ recepciones, puedeFacturar }: { recepciones: Recepcion[]; puedeFacturar: boolean }) {
  const [filtro, setFiltro] = useState<FiltroRecepciones>('todas');
  const lista = filtrarRecepciones(recepciones, filtro);
  const cuenta = (f: FiltroRecepciones) => filtrarRecepciones(recepciones, f).length;
  return (
    <section aria-label="Entregas recibidas" className="flex flex-col gap-2.5">
      <Segmentado etiqueta="Qué entregas ver" valor={filtro} onCambiar={setFiltro} opciones={[
        { valor: 'todas', texto: `Todas (${cuenta('todas')})` },
        { valor: 'falta', texto: `Faltan (${cuenta('falta')})` },
        { valor: 'registradas', texto: `Registradas (${cuenta('registradas')})` },
      ]} />
      {lista.length === 0 ? <VacioErp Icon={Search} mensaje="No hay entregas en este filtro." /> : (
        <div className="overflow-hidden rounded-card bg-surface ring-1 ring-line">
          <div className={cn('hidden gap-x-3 border-b border-line bg-light/70 px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted md:grid', COLUMNAS)} aria-hidden>
            <span>Entrega</span><span>Fecha</span><span className="text-right">Total</span><span className="text-right">Estado</span>
          </div>
          <ul className="divide-y divide-line">
            {lista.map((r, i) => <Fila key={r.id} r={r} puedeFacturar={puedeFacturar} className={enCascada(i)} />)}
          </ul>
        </div>
      )}
    </section>
  );
}

function Cuerpo({ recepciones, isLoading, error, puedeFacturar }: ListaComprasProps) {
  if (isLoading && recepciones.length === 0) return <EsqueletoLista />;
  if (error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{error}</p>;
  if (recepciones.length === 0) return <VacioErp Icon={Truck} mensaje="Todavía no hay ingresos registrados. Cuando complete una compra o recepción, aparecerá aquí." />;
  return <Tabla recepciones={recepciones} puedeFacturar={puedeFacturar} />;
}

export function ListaCompras(props: ListaComprasProps) {
  return (
    <div className="flex flex-col gap-3.5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Compras</h1>
        <p className="text-sm font-medium text-muted">Ingresos a inventario y su comprobante (factura o recibo).</p>
      </header>
      <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(0,1fr)_19rem]">
        <div className="order-last min-w-0 xl:order-first"><Cuerpo {...props} /></div>
        <PanelCompras r={resumenRecepciones(props.recepciones)} proveedores={props.proveedores}
          puedeComprar={props.puedeComprar} puedeRecibir={props.puedeRecibir} puedeFacturar={props.puedeFacturar} />
      </div>
    </div>
  );
}
