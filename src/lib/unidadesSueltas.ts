/**
 * unidadesSueltas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuándo hay que preguntar cómo se cobra una unidad suelta y a cuánto
 *            saldría de cada forma.
 *
 * POR QUÉ EXISTE: Regla del dueño (28-dic-2026): con un fardo en el ticket, una unidad más
 *            puede ser parte del pedido (precio del fardo) o consumo aparte (menudeo).
 *
 * DEPENDE DE: lib/ticketMadre.ts, lib/lineasMadre.ts
 * USADO EN:   hooks/useUnidadesSueltas.ts
 * ---------------------------------------------------------------
 */
import { lineasDe, totalDeLineas } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { agregarLista, presentacionDe, type Pedido, type Ticket, type Trato } from '@/lib/ticketMadre';

export interface PreguntaSueltas {
  producto: ProductoMadre;
  // El fardo o la caja que ya va en el ticket.
  empaque: string;
  cantidad: number;
  // A cuánto queda cada unidad; null = sin precio.
  precios: Record<Trato, number | null>;
}

const esSuelta = (p: ProductoMadre, x: Pedido) => x.cantidad > 0 && presentacionDe(p, x.presentacionId)?.factor === 1;

export const conTrato = (p: ProductoMadre, pedidos: Pedido[], trato: Trato): Pedido[] =>
  pedidos.map((x) => (esSuelta(p, x) ? { ...x, trato } : x));

function mayorEnTicket(t: Ticket, p: ProductoMadre) {
  const factores = t.piezas.filter((x) => x.productoId === p.productoId && !x.combo).flatMap((x) => presentacionDe(p, x.presentacionId) ?? []);
  return factores.filter((x) => x.factor > 1).sort((a, b) => b.factor - a.factor)[0] ?? null;
}

// Lo que costaría la unidad con esa respuesta. Se prueba con UNA: si se agregan 6 al pedido ya se arma otro fardo.
function precioCon(t: Ticket, p: ProductoMadre, uno: Pedido, trato: Trato): number | null {
  const r = agregarLista(t, p, [{ ...uno, cantidad: 1, trato }], 'busqueda', null);
  const despues = lineasDe(r.ticket, p.productoId);
  const suya = despues.find((l) => l.trato === trato && l.sabores[uno.varianteId]);
  // Sin renglón propio: con ella se completó otro fardo, y cuesta lo que faltaba para llegar a su precio.
  return suya ? suya.precio : Number((totalDeLineas(despues) - totalDeLineas(lineasDe(t, p.productoId))).toFixed(2));
}

// null = entra directo, sin preguntar.
export function preguntaDe(t: Ticket, p: ProductoMadre, pedidos: Pedido[]): PreguntaSueltas | null {
  const sueltas = pedidos.filter((x) => esSuelta(p, x));
  const primera = sueltas[0];
  const mayor = primera ? mayorEnTicket(t, p) : null;
  if (!primera || !mayor) return null;
  return {
    producto: p, empaque: mayor.nombre, cantidad: sueltas.reduce((a, x) => a + x.cantidad, 0),
    precios: { pedido: precioCon(t, p, primera, 'pedido'), aparte: precioCon(t, p, primera, 'aparte') },
  };
}
