/**
 * ProductosRevision.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los productos de la compra, solo para leer: cantidad, producto, costo y total, con encabezados.
 *
 * POR QUÉ EXISTE: En la revisión no se entendía qué era cada cifra (dueño, 29-dic-2026).
 *
 * DEPENDE DE: RenglonResumen, CifraTabla
 * USADO EN:   PasoConfirmarCompra
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { cn } from '@/lib/cn';
import { leerMonto } from '@/lib/formatCurrency';
import { subtotalRecepcion } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import { CifraTabla } from '../../CifraTabla';
import { cuanto, RenglonResumen } from './RenglonResumen';

interface ProductosRevisionProps { lineas: LineaRecepcion[]; porId: Map<string, Producto>; onEditar?: () => void }

// De lg a xl la tabla comparte ancho con el resumen y no cabe: ahí van los renglones del teléfono.
const COLUMNAS = 'hidden sm:grid lg:hidden xl:grid grid-cols-[minmax(0,1fr)_9rem_6.5rem_6.5rem] gap-x-4';
const MOVIL_INICIAL = 4;

function Fila({ l, porId, ocultaMovil }: { l: LineaRecepcion; porId: Map<string, Producto>; ocultaMovil?: boolean }) {
  const p = porId.get(l.productoId);
  if (!p) return null;
  return (
    <li className={cn(ocultaMovil && 'hidden sm:list-item')}>
      <div className={cn(COLUMNAS, 'items-baseline py-3 text-sm text-dark')}>
        <span className="min-w-0 break-words font-medium">{nombreConSabor(p, l.varianteId)}
          {l.bonificaciones.map((b) => {
            const pb = porId.get(b.productoId);
            return pb && <span key={b.clave} className="block text-xs font-normal text-mint-dark">Bonificación: {cuanto(b, pb)} de {nombreConSabor(pb, b.varianteId)}</span>;
          })}
        </span>
        <span className="tabular">{cuanto(l, p)}</span>
        <CifraTabla monto={leerMonto(l.costo) ?? 0} />
        <span className="font-semibold"><CifraTabla monto={subtotalRecepcion(l)} /></span>
      </div>
      <ul className="sm:hidden lg:block xl:hidden"><RenglonResumen l={l} porId={porId} /></ul>
    </li>
  );
}

export function ProductosRevision({ lineas, porId, onEditar }: ProductosRevisionProps) {
  const [verTodo, setVerTodo] = useState(false);
  if (lineas.length === 0) return null;
  const hayMas = lineas.length > MOVIL_INICIAL;
  return (
    <section aria-label="Productos de la compra" className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 px-4 py-1.5">
        <h2 className="text-base font-semibold tracking-tight text-dark">Productos</h2>
        {onEditar && <button type="button" onClick={onEditar} aria-label="Cambiar: Productos"
          className="-mr-2 inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full px-3 text-sm font-semibold text-primary hover:bg-primary-soft focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary">Cambiar</button>}
      </div>
      <div aria-hidden className={cn(COLUMNAS, 'border-t border-line bg-light px-4 py-2 text-xs font-medium text-muted')}>
        <span>Producto</span><span>Cantidad</span><span className="text-right">Costo</span><span className="text-right">Total</span>
      </div>
      <ul className="divide-y divide-line border-t border-line px-4">
        {lineas.map((l, i) => <Fila key={l.clave} l={l} porId={porId} ocultaMovil={hayMas && !verTodo && i >= MOVIL_INICIAL} />)}
      </ul>
      {hayMas && (
        <button type="button" onClick={() => setVerTodo((v) => !v)}
          className="flex min-h-11 w-full items-center justify-center border-t border-line text-sm font-semibold text-primary hover:bg-light sm:hidden">
          {verTodo ? 'Ver menos' : `Ver los ${lineas.length} productos`}
        </button>
      )}
    </section>
  );
}
