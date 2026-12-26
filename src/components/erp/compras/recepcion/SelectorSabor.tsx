/**
 * SelectorSabor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Elegir el sabor de una línea de la recepción o de una
 *            bonificación (solo si el producto tiene varios).
 *
 * POR QUÉ EXISTE: La factura trae «125 docenas Nachbx» y «275 Chich
 *            BBQ» del mismo producto madre: cada sabor lleva su propia
 *            existencia, así que cada línea dice cuál llegó. Empieza
 *            vacío a propósito: un sabor por defecto se guardaría mal
 *            sin que nadie lo note.
 *
 * DEPENDE DE: lib/sabores.ts, components/erp/inventario/CampoFila.tsx
 * USADO EN:   FilaRecepcion.tsx, BonificacionesLinea.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { conSabores } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import { CAMPO, Campo } from '../../inventario/CampoFila';

interface SelectorSaborProps {
  producto: Producto;
  valor: string | undefined;
  onCambiar: (varianteId: string) => void;
}

export function SelectorSabor({ producto, valor, onCambiar }: SelectorSaborProps) {
  if (!conSabores(producto)) return null;
  return (
    <select value={valor ?? ''} onChange={(e) => onCambiar(e.target.value)} aria-label={`Sabor de ${producto.nombre}`} className={CAMPO}>
      <option value="" disabled>Seleccione el sabor</option>
      {producto.sabores.map((s) => <option key={s.id} value={s.id}>{s.nombre}</option>)}
    </select>
  );
}

// Con su etiqueta «Sabor», para las filas en cuadrícula (inventario inicial, movimientos).
export function CampoSabor(props: SelectorSaborProps) {
  if (!conSabores(props.producto)) return null;
  return <Campo etiqueta="Sabor"><SelectorSabor {...props} /></Campo>;
}
