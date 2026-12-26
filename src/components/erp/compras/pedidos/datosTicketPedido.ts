/**
 * datosTicketPedido.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras para transformar un Pedido en las líneas y
 *            textos listos para dibujar en TicketPedido.tsx (SVG), y para
 *            partir nombres largos en renglones que quepan en 80 mm.
 *
 * POR QUÉ EXISTE: Ronda 19 (Punto 102): el SVG se exporta a imagen
 *            fuera de la página, así que necesita alturas y saltos de
 *            línea exactos calculados en TypeScript puro.
 *
 * DEPENDE DE: lib/calendarioPedidos.ts, lib/pedidos.ts, lib/recepcion.ts,
 *             lib/sabores.ts, lib/unidadesRecepcion.ts
 * USADO EN:   components/erp/compras/pedidos/TicketPedido.tsx,
 *             components/erp/compras/pedidos/HojaMandarPedido.tsx
 * ---------------------------------------------------------------
 */
import { textoDiaLargo } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { pendienteDe } from '@/lib/pedidos';
import { factorIva } from '@/lib/recepcion';
import { nombreConSabor } from '@/lib/sabores';
import { enPlural } from '@/lib/catalogo';
import type { Producto } from '@/types/catalogo';
import type { LineaPedido, Pedido } from '@/types/pedidos';

export interface LineaTicketPedido {
  cantidad: string;
  presentacion: string;
  producto: string;
  bonificacion?: boolean;
  precio?: number;
}

export interface DatosTicket {
  fecha: string;
  esperado: string;
  lineas: LineaTicketPedido[];
  total: number;
}

function unaLinea(
  l: LineaPedido,
  porVariante: Map<string, Producto>,
  iva: number,
): LineaTicketPedido | null {
  const falta = pendienteDe(l);
  if (falta <= 0) return null;
  const p = porVariante.get(l.variantId);
  const presBase = p?.presentaciones.find((x) => x.id === l.presentacionId)?.nombre.toLowerCase() ?? 'unidad';
  const nombre = p ? nombreConSabor(p, l.variantId) : 'Producto';
  const producto = l.bonificacion ? `${nombre} (bonificación)` : nombre;
  const precio = l.bonificacion ? 0 : Math.round(falta * l.costo * iva * 100) / 100;
  return {
    cantidad: falta.toLocaleString('es-GT'),
    presentacion: enPlural(falta, presBase),
    producto,
    bonificacion: l.bonificacion,
    precio,
  };
}

export function armarDatosTicket(
  pedido: Pedido,
  porVariante: Map<string, Producto>,
  conIva: boolean,
): DatosTicket {
  const iva = factorIva(conIva);
  const bonos = pedido.lineas.filter((l) => l.bonificacion);
  const lineas = pedido.lineas
    .filter((l) => !l.bonificacion)
    .flatMap((l) => {
      const pagada = unaLinea(l, porVariante, iva);
      if (!pagada) return [];
      const extras = bonos
        .filter((b) => b.de === l.id)
        .flatMap((b) => {
          const x = unaLinea(b, porVariante, iva);
          return x ? [x] : [];
        });
      return [pagada, ...extras];
    });
  const total = Math.round(lineas.reduce((s, x) => s + (x.precio ?? 0), 0) * 100) / 100;
  // creado trae hora UTC: de noche ya sería el día siguiente en Guatemala.
  const fecha = pedido.creado ? textoDiaLargo(hoyGT(new Date(pedido.creado))) : '';
  return { fecha, esperado: textoDiaLargo(pedido.llega), lineas, total };
}

/** Parte un texto largo en renglones que no superen maxChars (corta palabras si es necesario). */
export function envolverTexto(texto: string, maxChars: number): string[] {
  const limpio = texto.trim();
  if (!limpio) return [];
  const palabras = limpio.split(/\s+/);
  const renglones: string[] = [];
  let actual = '';
  for (const palabra of palabras) {
    if (!actual) {
      actual = palabra.length > maxChars ? palabra.slice(0, maxChars) : palabra;
      if (palabra.length > maxChars) renglones.push(actual, ...envolverTexto(palabra.slice(maxChars), maxChars));
      if (palabra.length > maxChars) actual = '';
      continue;
    }
    if (`${actual} ${palabra}`.length <= maxChars) {
      actual = `${actual} ${palabra}`;
      continue;
    }
    renglones.push(actual);
    actual = palabra;
    while (actual.length > maxChars) { renglones.push(actual.slice(0, maxChars)); actual = actual.slice(maxChars); }
  }
  if (actual) renglones.push(actual);
  return renglones;
}
