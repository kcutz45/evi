/**
 * ListaCompras.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Pantalla de Compras: a la izquierda la lista de entregas
 *            (filtro todas / falta registrar / registradas) y a la derecha
 *            el panel con recibir mercadería, resumen del mes y accesos.
 *
 * POR QUÉ EXISTE: Fase 3. Lo que entró y todavía no se registra es lo que
 *            hay que cuadrar con el proveedor. Solo pinta: los datos
 *            vienen de hooks/useCompras.ts.
 *
 * USADO EN:   app/(erp)/compras/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import { APP_TIME_ZONE } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import { filtrarRecepciones, resumenRecepciones, type FiltroRecepciones } from '@/lib/resumenRecepciones';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import { EsqueletoLista } from '../EsqueletoLista';
import { enCascada } from '../movimiento';
import { Segmentado } from '../Segmentado';
import { PanelCompras } from './inicio/PanelCompras';

interface ListaComprasProps {
  recepciones: Recepcion[];
  proveedores: number;
  isLoading: boolean;
  error: string | null;
  puedeRecibir: boolean;
  puedeFacturar: boolean;
}

const FECHA = new Intl.DateTimeFormat('es-GT', { timeZone: APP_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric' });
const COLUMNAS = 'md:grid-cols-[minmax(0,1.6fr)_minmax(6.5rem,0.9fr)_minmax(5.5rem,auto)_minmax(7.5rem,auto)]';
const ESTADO = 'w-fit whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-medium md:justify-self-end';
const VACIO = 'rounded-card bg-surface px-6 py-12 text-center text-sm font-medium text-muted ring-1 ring-line';

// «Falta registrar» lleva directo a registrar la compra, con la recepción ya elegida.
function Estado({ r, puedeFacturar }: { r: Recepcion; puedeFacturar: boolean }) {
  if (r.facturada) return <span className={`${ESTADO} bg-mint text-mint-ink`}>Registrada</span>;
  if (!puedeFacturar) return <span className={`${ESTADO} bg-gold-soft text-gold-ink`}>Falta registrar</span>;
  return <Link href={`${RUTA_NUEVA_FACTURA}?recepcion=${r.id}`} title="Registrar la compra con su factura o recibo"
    className={`${ESTADO} inline-flex min-h-11 items-center gap-0.5 bg-gold-soft text-gold-ink ring-1 ring-gold hover:ring-gold-dark lg:min-h-0`}>
    Falta registrar <ChevronRight size={14} aria-hidden /></Link>;
}

function Fila({ r, puedeFacturar, className }: { r: Recepcion; puedeFacturar: boolean; className: string }) {
  return (
    <li className={`grid grid-cols-2 items-center gap-x-3 gap-y-2 rounded-card bg-surface p-4 ring-1 ring-line ${COLUMNAS} ${className}`}>
      <div className="col-span-2 min-w-0 md:col-span-1">
        <p className="truncate font-semibold">{r.proveedor}</p>
        <p className="text-sm font-normal text-muted">{r.numero} · {r.lineas} producto{r.lineas === 1 ? '' : 's'}</p>
      </div>
      <p className="whitespace-nowrap text-sm font-normal text-muted">{FECHA.format(new Date(r.fecha))}<span className="block truncate text-xs">{r.ubicacion}</span></p>
      <p className="tabular whitespace-nowrap text-right font-semibold">{formatCurrency(r.valor)}</p>
      <Estado r={r} puedeFacturar={puedeFacturar} />
    </li>
  );
}

function Tabla({ recepciones, puedeFacturar }: { recepciones: Recepcion[]; puedeFacturar: boolean }) {
  const [filtro, setFiltro] = useState<FiltroRecepciones>('todas');
  const lista = filtrarRecepciones(recepciones, filtro);
  const cuenta = (f: FiltroRecepciones) => filtrarRecepciones(recepciones, f).length;
  return (
    <section aria-label="Entregas recibidas" className="flex flex-col gap-3">
      <Segmentado etiqueta="Qué entregas ver" valor={filtro} onCambiar={setFiltro} opciones={[
        { valor: 'todas', texto: `Todas (${cuenta('todas')})` },
        { valor: 'falta', texto: `Faltan (${cuenta('falta')})` },
        { valor: 'registradas', texto: `Registradas (${cuenta('registradas')})` },
      ]} />
      <div className={`hidden gap-x-3 px-4 text-xs font-medium uppercase tracking-wide text-muted md:grid ${COLUMNAS}`} aria-hidden>
        <span>Entrega</span><span>Fecha</span><span className="text-right">Total</span><span className="text-right">Estado</span>
      </div>
      {lista.length === 0 ? <p className={VACIO}>No hay entregas en este filtro.</p> : (
        <ul className="flex flex-col gap-2">{lista.map((r, i) => <Fila key={r.id} r={r} puedeFacturar={puedeFacturar} className={enCascada(i)} />)}</ul>
      )}
    </section>
  );
}

function Cuerpo({ recepciones, isLoading, error, puedeFacturar }: ListaComprasProps) {
  if (isLoading && recepciones.length === 0) return <EsqueletoLista />;
  if (error) return <p role="alert" className="rounded-card bg-gold-soft px-6 py-10 text-center font-semibold text-gold-ink">{error}</p>;
  if (recepciones.length === 0) return <p className={VACIO}>Todavía no has recibido mercadería. Cuando llegue el camión, tocá «Recibir mercadería».</p>;
  return <Tabla recepciones={recepciones} puedeFacturar={puedeFacturar} />;
}

export function ListaCompras(props: ListaComprasProps) {
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="text-2xl font-semibold tracking-tight">Compras</h1>
        <p className="text-sm font-medium text-muted">Lo que entra a bodega y su papel (factura o recibo).</p>
      </header>
      <div className="grid items-start gap-5 xl:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="order-last min-w-0 xl:order-first"><Cuerpo {...props} /></div>
        <PanelCompras r={resumenRecepciones(props.recepciones)} proveedores={props.proveedores}
          puedeRecibir={props.puedeRecibir} puedeFacturar={props.puedeFacturar} />
      </div>
    </div>
  );
}
