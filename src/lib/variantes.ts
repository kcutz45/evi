/**
 * variantes.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Funciones puras de las variantes de un producto (sabores,
 *            colores…): qué muestra cada una en la ficha (existencia,
 *            códigos, precio propio) y cómo se arma lo que se guarda.
 *
 * POR QUÉ EXISTE: Antes los sabores se escribían separados por coma y
 *            todos compartían códigos y precio. El cliente pidió
 *            (17-dic-2026) agregarlos uno por uno, cada uno con sus códigos
 *            y, si cuesta distinto, su propio precio.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/constants.ts, types/catalogo.ts, types/precios.ts
 * USADO EN:   services/erp/varianteService.ts, hooks/useVarianteProducto.ts,
 *             components/erp/productos/variantes/*
 * ---------------------------------------------------------------
 */
import { MAX_LARGO_SABOR } from '@/lib/constants';
import { leerMonto } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';
import type { FichaProducto } from '@/types/precios';

export interface ItemVariante {
  presentacionId: string;
  codigo: string | null;
  // undefined = no se toca; null = sin precio propio (usa el general).
  precio?: number | null;
}

export interface VarianteAGuardar {
  productoId: string;
  // null = variante nueva.
  varianteId: string | null;
  nombre: string;
  // Nombre para la variante que ya existía, si todavía se llama igual que el producto.
  nombrePrincipal: string | null;
  items: ItemVariante[];
}

// Lo que se escribe en la hoja: códigos y precios por presentación (texto crudo).
export interface FormaVariante {
  nombre: string;
  nombrePrincipal: string;
  codigos: Record<string, string>;
  precios: Record<string, string>;
}

export interface FilaVariante {
  id: string;
  nombre: string;
  sku: string;
  existencia: number;
  presentaciones: { id: string; nombre: string; codigos: string[]; precio: number | null; propio: boolean }[];
}

/** Todavía tiene la única variante con que nació (se llama igual que el producto). */
export const sinNombrar = (p: Producto) =>
  p.sabores.length === 1 && p.sabores[0]?.nombre.trim().toLowerCase() === p.nombre.trim().toLowerCase();

/** El precio propio de una variante en la lista principal, desde 1; null = usa el general. */
export function precioPropio(f: FichaProducto, varianteId: string, presentacionId: string): number | null {
  const fila = f.precios.find((x) => x.variant_id === varianteId && x.presentation_id === presentacionId
    && x.price_list_id === f.listaPrincipal && x.min_qty === 1);
  return fila ? fila.price : null;
}

export function filasVariantes(f: FichaProducto): FilaVariante[] {
  const p = f.producto;
  return p.sabores.map((s, i) => ({
    id: s.id, nombre: s.nombre, sku: s.sku, existencia: f.porSabor[s.id] ?? 0,
    presentaciones: p.presentaciones.map((x) => {
      const propio = precioPropio(f, s.id, x.id);
      // Los códigos sin variante (los viejos) son de la principal.
      const codigos = x.codigosDetalle.filter((c) => c.varianteId === s.id || (i === 0 && c.varianteId === null)).map((c) => c.codigo);
      return { id: x.id, nombre: x.nombre, codigos, precio: propio ?? x.precio, propio: propio !== null };
    }),
  }));
}

export function formaVariante(f: FichaProducto, varianteId: string | null): FormaVariante {
  const s = f.producto.sabores.find((x) => x.id === varianteId);
  const precios: Record<string, string> = {};
  if (s) f.producto.presentaciones.forEach((x) => { const v = precioPropio(f, s.id, x.id); if (v !== null) precios[x.id] = v.toFixed(2); });
  return { nombre: s?.nombre ?? '', nombrePrincipal: '', codigos: {}, precios };
}

/** Al agregar la segunda variante, la primera necesita su propio nombre (hoy se llama como el producto). */
export const pideNombrePrincipal = (p: Producto, varianteId: string | null) => varianteId === null && sinNombrar(p);

// Los nombres con que no puede chocar: los de las otras variantes (o el nuevo de la principal).
function otrosNombres(forma: FormaVariante, p: Producto, varianteId: string | null): string[] {
  if (pideNombrePrincipal(p, varianteId)) return [forma.nombrePrincipal.trim().toLowerCase()];
  return p.sabores.filter((s) => s.id !== varianteId).map((s) => s.nombre.trim().toLowerCase());
}

export type FaltasVariante = Partial<Record<'nombre' | 'nombrePrincipal' | `precio:${string}`, string>>;

export function faltasVariante(forma: FormaVariante, p: Producto, varianteId: string | null): FaltasVariante {
  const faltas: FaltasVariante = {};
  const nombre = forma.nombre.trim().toLowerCase();
  if (!nombre) faltas.nombre = 'Escribí el nombre de la variante (por ejemplo, el sabor).';
  else if (forma.nombre.trim().length > MAX_LARGO_SABOR) faltas.nombre = `Hasta ${MAX_LARGO_SABOR} letras.`;
  else if (otrosNombres(forma, p, varianteId).includes(nombre)) faltas.nombre = 'Ya hay una variante con ese nombre.';
  if (pideNombrePrincipal(p, varianteId) && !forma.nombrePrincipal.trim()) {
    faltas.nombrePrincipal = 'Escribí cómo se llama la que ya tenés (por ejemplo, «Fresa»).';
  }
  Object.entries(forma.precios).forEach(([id, t]) => { if (t.trim() && leerMonto(t) === null) faltas[`precio:${id}`] = 'Escribí un precio como 12.50.'; });
  return faltas;
}

export function aVarianteAGuardar(f: FichaProducto, varianteId: string | null, forma: FormaVariante, puedePrecios: boolean): VarianteAGuardar {
  const p = f.producto;
  const items = p.presentaciones.map((x): ItemVariante => {
    const codigo = forma.codigos[x.id]?.trim() || null;
    if (!puedePrecios) return { presentacionId: x.id, codigo };
    const texto = forma.precios[x.id]?.trim() ?? '';
    const antes = varianteId ? precioPropio(f, varianteId, x.id) : null;
    // Vacío: si tenía precio propio se le quita; si no, no se toca.
    const precio = texto ? leerMonto(texto) : antes !== null ? null : undefined;
    return { presentacionId: x.id, codigo, ...(precio === undefined ? {} : { precio }) };
  });
  const principal = pideNombrePrincipal(p, varianteId) ? forma.nombrePrincipal.trim() : null;
  return { productoId: p.id, varianteId, nombre: forma.nombre.trim(), nombrePrincipal: principal || null, items };
}
