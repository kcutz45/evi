/**
 * FilaTabla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una fila de la venta en pantalla grande: cantidad, descripción,
 *            precio, total y quitar.
 *
 * POR QUÉ EXISTE: Cada presentación es su propia fila («Coca Jumbo · Fardo de 6»), como
 *            en el sistema que el cliente ya usa (28-dic-2026).
 *
 * DEPENDE DE: LineaMadre.tsx (piezas), CampoPrecio.tsx, lib/lineasMadre.ts, lib/precioManual.ts
 * USADO EN:   components/erp/vender/TablaVenta.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ChevronDown, Trash2 } from 'lucide-react';
import { useState } from 'react';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreSabor, totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import { claveDePrecio } from '@/lib/precioManual';
import { unidadDe } from '@/lib/ticketMadre';
import { AccionesSabor, PanelCambiarFila, type AccionesTicket } from './AccionesLinea';
import { CampoPrecio } from './CampoPrecio';
import { ChipsSabores, ControlesUnSabor } from './LineaMadre';
import { VentanaCambiar } from './VentanaCambiar';

// Cantidad · Descripción · Precio · Total · Quitar.
export const COLUMNAS_VENTA = 'grid grid-cols-[7.5rem_minmax(0,1fr)_7rem_6rem_2.25rem] gap-x-3 2xl:grid-cols-[7.5rem_minmax(0,1fr)_8rem_7rem_2.25rem] 2xl:gap-x-5';

interface FilaTablaProps extends AccionesTicket { linea: LineaCobro; libres: number }

// «Fardo de 6» → «Fardo»: cuánto trae ya se lee en el selector.
const sinNumero = (nombre: string) => nombre.replace(/ (de|x) ?\d+.*$/i, '');
const minuscula = (n: number, nombre: string) => enPlural(n, nombre).toLowerCase();

// «Quedan 683 fardos»: en lo mismo que se está vendiendo.
function textoQuedan(l: LineaCobro, libres: number): string {
  const n = Math.floor(libres / l.presentacion.factor);
  return n > 0 ? `${n === 1 ? 'Queda' : 'Quedan'} ${n.toLocaleString('en-US')} ${minuscula(n, sinNumero(l.presentacion.nombre))}` : 'Sin más existencia';
}

function CeldaCantidad({ linea: l, directo, onSinStock, ...a }: FilaTablaProps & { directo: boolean; onSinStock: () => void }) {
  if (!directo) return <span className="tabular text-center text-base font-semibold text-dark">{l.cantidad}</span>;
  return <ControlesUnSabor p={l.producto} linea={l} onQuitarTodas={a.onQuitarTodas} onSumar={a.onSumar} onPonerCantidad={a.onPonerCantidad} onSinStock={onSinStock} />;
}

const CHIP = 'inline-flex h-7 items-center gap-1 rounded-tile px-2 text-sm font-medium text-dark ring-1 ring-line';

function CeldaDescripcion({ l, libres, sabor, onCambiar }: { l: LineaCobro; libres: number; sabor: string | null; onCambiar: (() => void) | null }) {
  const { factor, nombre } = l.presentacion;
  const unidades = l.cantidad * factor;
  const rebajado = l.precioLista !== null && l.precio !== null && l.precio < l.precioLista;
  const pres = factor > 1 && !/\d/.test(nombre) ? `${nombrePresentable(nombre)} de ${factor}` : nombrePresentable(nombre);
  return (
    <div className="min-w-0">
      <p className="break-words text-base font-semibold leading-snug text-dark">{l.producto.nombre}{sabor && <span className="font-medium"> · {sabor}</span>}</p>
      <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-sm text-muted">
        {onCambiar
          ? <button type="button" tabIndex={-1} aria-label={`Cambiar presentación de ${l.producto.nombre}`} onClick={onCambiar} className={cn(CHIP, 'bg-surface transition-colors hover:bg-primary-soft hover:ring-primary')}>{pres}<ChevronDown size={14} className="text-muted" aria-hidden /></button>
          : <span>{pres}</span>}
        {l.trato === 'aparte' && <span className="font-medium text-dark">Aparte / consumo</span>}
        <span className="tabular">
          {factor > 1 && <>{unidades.toLocaleString('en-US')} {minuscula(unidades, unidadDe(l.producto)?.nombre ?? 'Unidad')} · </>}
          {rebajado && l.precioLista !== null && <>Precio normal {formatCurrency(l.precioLista)} · </>}
          <span className={cn(libres < factor && 'font-medium text-gold-ink')}>{textoQuedan(l, libres)}</span>
        </span>
      </p>
    </div>
  );
}

// 'cambiar' o el sabor que se está editando.
type Panel = string | null;

function Desplegado({ panel, linea: l, unico, onHecho, ...a }: FilaTablaProps & { panel: Panel; unico: string | null; onHecho: () => void }) {
  const p = l.producto;
  if (panel === null) return null;
  if (panel === 'cambiar' && unico) {
    return <VentanaCambiar p={p} linea={l} varianteId={unico} onCerrar={onHecho} onGuardar={(pedido) => a.onPonerCantidad(l.piezas.map((x) => x.id), p.productoId, pedido)} />;
  }
  if (panel === 'cambiar') return <PanelCambiarFila p={p} linea={l} onCambiarTodas={a.onCambiarTodas} onQuitarTodas={a.onQuitarTodas} onHecho={onHecho} />;
  return <AccionesSabor p={p} linea={l} varianteId={panel} onQuitar={a.onQuitar} onQuitarTodas={a.onQuitarTodas} onSumar={a.onSumar}
    onCambiar={a.onCambiar} onCambiarTodas={a.onCambiarTodas} onPonerCantidad={a.onPonerCantidad} onHecho={onHecho} />;
}

// Todo lo que decide la fila antes de pintarse.
function datosDeFila(l: LineaCobro) {
  const p = l.producto;
  const sabores = Object.entries(l.sabores).filter(([, n]) => n > 0);
  const unico = sabores.length === 1 ? sabores[0]?.[0] ?? null : null;
  return {
    sabores, unico, sabor: unico && p.variantes.length > 1 ? nombreSabor(p, unico) : null,
    puedeCambiar: p.presentaciones.length > 1 || (unico !== null && p.variantes.length > 1),
    // Un renglón puede juntar varios sabores: el precio va a todos.
    claves: l.presentacion.surtida ? [claveDePrecio(l.presentacion.id, null)] : sabores.map(([v]) => claveDePrecio(l.presentacion.id, v, l.trato === 'aparte')),
  };
}

// Lo que hay que saber del precio puesto. Bajo el costo no deja cobrar; más caro, solo avisa.
function AvisoPrecio({ l, esBajo }: { l: LineaCobro; esBajo: boolean }) {
  if (l.precio === null || l.precioLista === null) return null;
  const normal = `Su precio normal es ${formatCurrency(l.precioLista)}.`;
  if (esBajo) return <p role="alert" className="text-sm font-medium text-gold-ink">Queda por debajo del costo: no se puede vender así.{l.precioLista > l.precio && ` ${normal}`}</p>;
  return l.precio > l.precioLista ? <p className="text-sm text-muted">{normal}</p> : null;
}

export function FilaTabla(props: FilaTablaProps) {
  const { linea: l, libres } = props;
  const [panel, setPanel] = useState<Panel>(null);
  const [aviso, setAviso] = useState<string | null>(null);
  const d = datosDeFila(l);
  const lista = l.precioLista;
  const alternar = (x: string) => { setAviso(null); setPanel((a) => (a === x ? null : x)); };
  const poner = (precio: number) => { setAviso(null); props.onPonerPrecio(l.producto.productoId, d.claves, precio === lista || lista === null ? null : { precio, sube: precio > lista }); };
  return (
    <li className="flex flex-col gap-2 border-b border-line py-3">
      <div className={cn(COLUMNAS_VENTA, 'items-center')}>
        <CeldaCantidad {...props} directo={d.unico !== null} onSinStock={() => setAviso('No alcanza la existencia para esa cantidad.')} />
        <CeldaDescripcion l={l} libres={libres} sabor={d.sabor} onCambiar={d.puedeCambiar ? () => alternar('cambiar') : null} />
        <div>
          {l.precio === null || lista === null ? <span className="block text-right text-sm font-semibold text-gold-ink">Sin precio</span> : (
            <CampoPrecio etiqueta={l.producto.nombre} precio={l.precio} onPoner={poner} />
          )}
        </div>
        <span className="pl-4 text-base font-semibold text-dark"><CifraTabla monto={totalDeLineas([l])} /></span>
        <button type="button" tabIndex={-1} aria-label={`Quitar ${l.producto.nombre}`} onClick={() => props.onQuitarTodas(l.piezas.map((x) => x.id))}
          className="grid size-9 place-items-center rounded-tile text-muted transition-colors hover:bg-track hover:text-dark"><Trash2 size={16} aria-hidden /></button>
      </div>
      {d.unico === null && <ChipsSabores p={l.producto} factor={l.presentacion.factor} sabores={d.sabores} abierto={panel === 'cambiar' ? null : panel} onElegir={alternar} />}
      <AvisoPrecio l={l} esBajo={props.esBajoCosto(l)} />
      {aviso && <p role="alert" className="text-sm font-medium text-gold-ink">{aviso}</p>}
      <Desplegado {...props} panel={panel} unico={d.unico} onHecho={() => setPanel(null)} />
    </li>
  );
}
