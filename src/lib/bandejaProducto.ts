/**
 * bandejaProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras para la bandeja de selección dentro de
 *            HojaProducto, indexada por (presentacionId, varianteId).
 *
 * POR QUÉ EXISTE: Un cliente puede pedir en el mismo producto madre
 *            «2 docenas de Chich BBQ y 5 unidades de Maní Jap». Guardar
 *            el estado por clave compuesta evita que cambiar de
 *            presentación sobreescriba o borre lo ya elegido, y descuenta
 *            el stock ya comprometido en otras presentaciones.
 *
 * DEPENDE DE: lib/madreSchemas.ts, lib/lineasMadre.ts, lib/ticketMadre.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx,
 *             components/erp/vender/BandejaProducto.tsx
 * ---------------------------------------------------------------
 */

import { enEscala, precioDe } from '@/lib/lineasMadre';
import type { Presentacion, ProductoMadre, Variante } from '@/lib/madreSchemas';
import type { Pedido } from '@/lib/ticketMadre';

export type MapaBandeja = Record<string, number>;

export interface ItemBandeja {
  clave: string;
  variante: Variante;
  presentacion: Presentacion;
  cantidad: number;
  unidades: number;
  subtotal: number | null;
}

export const claveBandeja = (presentacionId: string, varianteId: string): string =>
  `${presentacionId}::${varianteId}`;

export function unidadesEnOtrasPres(
  producto: ProductoMadre,
  bandeja: MapaBandeja,
  varianteId: string,
  presentacionActualId: string,
): number {
  let usadas = 0;
  for (const pres of producto.presentaciones) {
    if (pres.id === presentacionActualId) continue;
    const cant = bandeja[claveBandeja(pres.id, varianteId)] ?? 0;
    if (cant > 0) usadas += cant * pres.factor;
  }
  return usadas;
}

export function itemsDeBandeja(producto: ProductoMadre, bandeja: MapaBandeja): ItemBandeja[] {
  const items: ItemBandeja[] = [];
  const dePres = (id: string) => producto.variantes.reduce((a, v) => a + (bandeja[claveBandeja(id, v.id)] ?? 0), 0);
  const unidades = producto.presentaciones.reduce((a, x) => a + dePres(x.id) * x.factor, 0);
  for (const pres of producto.presentaciones) {
    for (const v of producto.variantes) {
      const clave = claveBandeja(pres.id, v.id);
      const cantidad = bandeja[clave] ?? 0;
      if (cantidad <= 0) continue;
      const precio = precioDe(producto, pres, v.id, enEscala(pres, dePres(pres.id), unidades));
      items.push({
        clave,
        variante: v,
        presentacion: pres,
        cantidad,
        unidades: cantidad * pres.factor,
        subtotal: precio === null ? null : Number((precio * cantidad).toFixed(2)),
      });
    }
  }
  return items;
}

export function pedidosDeBandeja(items: ItemBandeja[]): Pedido[] {
  return items.map((it) => ({
    varianteId: it.variante.id,
    presentacionId: it.presentacion.id,
    cantidad: it.cantidad,
  }));
}

export function subtotalDeBandeja(items: ItemBandeja[]): number | null {
  if (items.length === 0) return 0;
  if (items.some((it) => it.subtotal === null)) return null;
  return Number(items.reduce((acc, it) => acc + (it.subtotal ?? 0), 0).toFixed(2));
}

// Convierte toda la bandeja a otra presentación (ej. si marcó Unidad y eran Docenas),
// respetando el stock disponible de cada sabor.
export function cambiarPresBandeja(
  producto: ProductoMadre,
  bandeja: MapaBandeja,
  nuevaPresId: string,
  disponible: (varianteId: string) => number,
): { bandeja: MapaBandeja; ajustados: string[] } {
  const nueva = producto.presentaciones.find((x) => x.id === nuevaPresId);
  if (!nueva) return { bandeja, ajustados: [] };
  const porSabor = new Map<string, number>();
  for (const pres of producto.presentaciones) {
    for (const v of producto.variantes) {
      const cant = bandeja[claveBandeja(pres.id, v.id)] ?? 0;
      if (cant > 0) porSabor.set(v.id, (porSabor.get(v.id) ?? 0) + cant);
    }
  }
  const nombres = new Map(producto.variantes.map((v) => [v.id, v.nombre]));
  const next: MapaBandeja = {};
  const ajustados: string[] = [];
  for (const [varianteId, cant] of porSabor.entries()) {
    const max = Math.floor(disponible(varianteId) / nueva.factor);
    const ajustada = Math.min(cant, max);
    if (ajustada > 0) next[claveBandeja(nuevaPresId, varianteId)] = ajustada;
    if (ajustada < cant) ajustados.push(nombres.get(varianteId) ?? 'Sabor');
  }
  return { bandeja: next, ajustados };
}
