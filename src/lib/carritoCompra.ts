/**
 * carritoCompra.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Un mismo producto comprado en varias presentaciones: 2 cajas y 5 tabletas. Agrupa sus renglones y agrega otro.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): solo podía llevar una presentación por producto y no quedaba claro qué compraba.
 *
 * DEPENDE DE: lib/recepcion.ts, lib/unidadesRecepcion.ts
 * USADO EN:   hooks/useRecepcion.ts, components/erp/compras/comprar/GrupoCarrito.tsx
 * ---------------------------------------------------------------
 */
import { leerMonto, leerNumero } from '@/lib/formatCurrency';
import { nombreBase } from '@/lib/inventario';
import { presentacionDe } from '@/lib/recepcion';
import { conSabores } from '@/lib/sabores';
import { textoUnidades } from '@/lib/unidadesRecepcion';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';

export interface GrupoLineas { clave: string; productoId: string; lineas: LineaRecepcion[] }

/** Los renglones del mismo producto (y sabor) quedan juntos, en el orden en que se agregaron. */
export function agruparLineas(lineas: LineaRecepcion[]): GrupoLineas[] {
  const grupos = new Map<string, GrupoLineas>();
  for (const l of lineas) {
    const clave = `${l.productoId}|${l.varianteId ?? ''}`;
    const g = grupos.get(clave);
    if (g) g.lineas.push(l);
    else grupos.set(clave, { clave, productoId: l.productoId, lineas: [l] });
  }
  return [...grupos.values()];
}

/** En el ticket de compra cada producto sale una vez, con todos sus sabores adentro. */
export function agruparPorProducto(lineas: LineaRecepcion[]): GrupoLineas[] {
  const grupos = new Map<string, GrupoLineas>();
  for (const l of lineas) {
    const g = grupos.get(l.productoId) ?? { clave: l.productoId, productoId: l.productoId, lineas: [] };
    g.lineas.push(l);
    grupos.set(l.productoId, g);
  }
  return [...grupos.values()];
}

/** Otro sabor del mismo producto, con su presentación y costo; cuál es, lo elige la persona. */
export const agregarSabor = (lineas: LineaRecepcion[], clave: string, nueva: string): LineaRecepcion[] =>
  lineas.flatMap((l) => (l.clave === clave
    ? [l, { ...l, clave: nueva, varianteId: undefined, cantidad: '1', lote: '', vence: '', bonificaciones: [], pedido: undefined }] : [l]));

/** Las presentaciones que todavía no están en la compra, de la más grande a la más chica. */
export function presentacionesLibres(p: Producto, lineas: LineaRecepcion[]): PresentacionProducto[] {
  return p.presentaciones.filter((x) => !lineas.some((l) => l.presentacionId === x.id)).sort((a, b) => b.factor - a.factor);
}

/** «Caja (100 tabletas)»: lo que trae cada una. */
export function contenidoDe(p: Producto, pres: PresentacionProducto): string | null {
  return pres.factor > 1 ? textoUnidades(pres.factor, nombreBase(p).toLowerCase()) : null;
}

/** Total en unidad base de todos los renglones pagados: «205 tabletas». */
export function totalDelGrupo(p: Producto, lineas: LineaRecepcion[]): string {
  const total = lineas.reduce((t, l) => t + (leerNumero(l.cantidad) ?? 0) * (presentacionDe(l, p)?.factor ?? 0), 0);
  return textoUnidades(Math.round(total * 1000) / 1000, nombreBase(p).toLowerCase());
}

// Sin costo anterior, se propone el proporcional al de la otra presentación.
function costoProporcional(p: Producto, vecina: LineaRecepcion, presentacionId: string): string {
  const costo = leerMonto(vecina.costo);
  const de = presentacionDe(vecina, p)?.factor;
  const a = presentacionDe({ presentacionId }, p)?.factor;
  return costo && de && a ? ((costo / de) * a).toFixed(2) : '';
}

/** Volver a elegir lo que ya está suma uno en vez de repetir el renglón. */
export function sumarSiYaEsta(lineas: LineaRecepcion[], p: Producto, nueva: LineaRecepcion): LineaRecepcion[] | null {
  if (conSabores(p)) return null;
  const igual = lineas.find((l) => l.productoId === p.id && l.presentacionId === nueva.presentacionId);
  if (!igual) return null;
  return lineas.map((l) => (l === igual ? { ...l, cantidad: String((leerNumero(l.cantidad) ?? 0) + 1) } : l));
}

/** Otra presentación del mismo producto y sabor, justo debajo de la que ya está. */
export function agregarAlLado(lineas: LineaRecepcion[], clave: string, porId: Map<string, Producto>, crear: (p: Producto) => LineaRecepcion): LineaRecepcion[] {
  return lineas.flatMap((l) => {
    const p = l.clave === clave ? porId.get(l.productoId) : undefined;
    if (!p) return [l];
    const nueva = crear(p);
    return [l, { ...nueva, varianteId: l.varianteId, cantidad: '1', costo: nueva.costo || costoProporcional(p, l, nueva.presentacionId) }];
  });
}
