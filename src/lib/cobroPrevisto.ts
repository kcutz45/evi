/**
 * cobroPrevisto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuánto cobrará el ticket por lo que se está por agregar y, si
 *            lo agrupa («3 blísteres y 5 tabletas»), cómo.
 *
 * POR QUÉ EXISTE: La ventana decía Q31.50 y el ticket cobraba Q28.50 porque
 *            agrupa en la presentación más barata. Se usa el mismo cálculo
 *            en los dos lados y se explica.
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/ticketMadre.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx, LineaMadre.tsx
 * ---------------------------------------------------------------
 */
import { enPlural } from '@/lib/catalogo';
import { lineasDe, totalDeLineas, type LineaCobro } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { elMenor } from '@/lib/preciosMadre';
import { TICKET_VACIO, type Pedido, type Pieza } from '@/lib/ticketMadre';

export interface CobroPrevisto { total: number | null; agrupado: string | null }

const seAgrupo = (l: LineaCobro) => l.piezas.some((x) => x.presentacionId !== l.presentacion.id);

/** «Se cobra como 3 blísteres y 5 tabletas: le sale más barato.» null si va tal como se pidió. */
export function textoAgrupado(lineas: LineaCobro[]): string | null {
  if (!lineas.some(seAgrupo)) return null;
  const partes = lineas.map((l) => `${l.cantidad} ${enPlural(l.cantidad, l.presentacion.nombre).toLowerCase()}`);
  return `Se cobra como ${partes.join(' y ')}: le sale a menor precio.`;
}

// tope: lo más que se cobra por unidad cuando van al precio del fardo que ya está en el ticket.
export function cobroPrevisto(p: ProductoMadre, { varianteId, presentacionId, cantidad, trato = null }: Pedido, tope: number | null = null): CobroPrevisto {
  const factor = p.presentaciones.find((x) => x.id === presentacionId)?.factor ?? 1;
  const piezas = Array.from({ length: Math.max(0, cantidad) }, (_, id): Pieza => (
    { id, productoId: p.productoId, varianteId, presentacionId, salidas: { previsto: factor }, modo: 'busqueda', codigo: null, combo: null, trato }
  ));
  const lineas = lineasDe({ ...TICKET_VACIO, piezas, productos: { [p.productoId]: p } }, p.productoId);
  const total = (l: LineaCobro) => (l.presentacion.factor === 1 && tope !== null ? (elMenor(l.precio, tope) ?? 0) * l.cantidad : totalDeLineas([l]));
  const conPrecio = lineas.length > 0 && lineas.every((l) => l.precio !== null);
  return { total: conPrecio ? lineas.reduce((a, l) => a + total(l), 0) : null, agrupado: textoAgrupado(lineas) };
}
