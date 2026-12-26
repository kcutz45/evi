/**
 * comboBorrador.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: El formulario de un combo mientras se llena (textos tal
 *            como se escriben) y su paso a lo que se guarda, con los
 *            errores explicados en palabras de la tienda.
 *
 * POR QUÉ EXISTE: La hoja del combo solo pinta; aquí se decide qué falta
 *            («elegí qué va de regalo») sin depender de React.
 *
 * DEPENDE DE: lib/comboSchemas.ts, lib/constants.ts
 * USADO EN:   components/erp/combos/HojaEditarCombo.tsx
 * ---------------------------------------------------------------
 */
import type { Combo, ComboNuevo, RolCombo } from '@/lib/comboSchemas';
import { MAX_CANTIDAD_COMBO } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';
import type { Producto } from '@/types/catalogo';

export const MAX_NOMBRE_COMBO = 60;

export interface ItemBorrador { presentacionId: string; varianteId: string | null; rol: RolCombo; etiqueta: string }

export interface BorradorCombo {
  nombre: string;
  modo: Combo['modo'];
  paga: string;
  regalo: string;
  precio: string;
  cupo: string;
  topeTotal: string;
  topeVenta: string;
  items: ItemBorrador[];
}

const texto = (n: number | null) => (n === null ? '' : String(n));

export function borradorDe(c: Combo | null): BorradorCombo {
  if (!c) return { nombre: '', modo: 'regalo', paga: '6', regalo: '1', precio: '', cupo: '', topeTotal: '', topeVenta: '', items: [] };
  return {
    nombre: c.nombre, modo: c.modo, paga: texto(c.paga), regalo: texto(c.regalo || null), precio: texto(c.precio),
    cupo: texto(c.cupoRegalos), topeTotal: texto(c.topeTotal), topeVenta: texto(c.topeVenta),
    items: c.items.map((i) => ({
      presentacionId: i.presentacionId, varianteId: i.varianteId, rol: i.rol,
      etiqueta: `${i.producto} · ${i.presentacion}${i.variante ? ` · ${i.variante}` : ''}`,
    })),
  };
}

// «Combo Tortrix»: así el nombre es opcional.
export function nombreSugerido(b: BorradorCombo): string {
  const primero = b.items.find((i) => i.rol === 'paga')?.etiqueta.split(' · ')[0];
  return primero ? `Combo ${primero}`.slice(0, MAX_NOMBRE_COMBO) : '';
}

/** El combo en una frase, como lo entiende el cliente; null mientras falten datos. */
export function fraseCombo(b: BorradorCombo): string | null {
  const c = cantidades(b);
  if ('error' in c || !b.items.some((i) => i.rol === 'paga')) return null;
  return c.precio !== null ? `${c.paga} por ${formatCurrency(c.precio)}` : `Pague ${c.paga} y lleve ${c.regalo} de regalo`;
}

/** Lo que cuestan por separado; null si los productos elegidos tienen precios distintos. */
export function precioNormal(b: BorradorCombo, productos: Producto[]): number | null {
  const ids = new Set(b.items.filter((i) => i.rol === 'paga').map((i) => i.presentacionId));
  const precios = new Set(productos.flatMap((p) => p.presentaciones.filter((x) => ids.has(x.id)).map((x) => x.precio)));
  const [unico] = precios;
  const paga = entero(b.paga);
  return precios.size === 1 && unico && paga ? Math.round(unico * paga * 100) / 100 : null;
}

// '' = sin tope; un entero de 1 en adelante; NaN si se escribió algo que no es.
function entero(t: string): number | null {
  if (!t.trim()) return null;
  const n = Number(t);
  return Number.isInteger(n) && n >= 1 && n <= MAX_CANTIDAD_COMBO ? n : Number.NaN;
}

function cantidades(b: BorradorCombo): { error: string } | { paga: number; regalo: number; precio: number | null } {
  const paga = entero(b.paga);
  const regalo = b.modo === 'regalo' ? entero(b.regalo) : 0;
  const precio = b.modo === 'precio' ? Number(b.precio) : null;
  if (paga === null || Number.isNaN(paga)) return { error: `¿Cuántas se pagan? Un número de 1 a ${MAX_CANTIDAD_COMBO}.` };
  if (regalo === null || Number.isNaN(regalo)) return { error: '¿Cuántas van de regalo? Un número de 1 en adelante.' };
  if (precio !== null && !(precio > 0)) return { error: 'Ingrese el precio del combo, como 25.' };
  return { paga, regalo, precio };
}

export function aGuardar(b: BorradorCombo): { combo: ComboNuevo } | { error: string } {
  const c = cantidades(b);
  if ('error' in c) return c;
  const cupo = b.cupo.trim() ? Number(b.cupo) : 0;
  const [topeTotal, topeVenta] = [entero(b.topeTotal), entero(b.topeVenta)];
  if (!Number.isInteger(cupo) || cupo < 0) return { error: 'El cupo de regalos es un número entero.' };
  if (Number.isNaN(topeTotal) || Number.isNaN(topeVenta)) return { error: 'Los topes son números enteros (o déjelos vacíos).' };
  const items = b.items.filter((i) => b.modo === 'regalo' || i.rol === 'paga');
  if (!items.some((i) => i.rol === 'paga')) return { error: 'Seleccione qué productos se pagan.' };
  if (b.modo === 'regalo' && !items.some((i) => i.rol === 'regalo')) return { error: 'Seleccione qué producto va de regalo.' };
  const nombre = b.nombre.trim() || nombreSugerido(b);
  if (nombre.length < 2) return { error: 'Ingrese el nombre del combo.' };
  return {
    combo: {
      nombre, modo: b.modo, paga: c.paga, regalo: c.regalo, precio: c.precio, cupoRegalos: cupo,
      topeTotal, topeVenta, items: items.map((i) => ({ presentacionId: i.presentacionId, varianteId: i.varianteId, rol: i.rol })),
    },
  };
}

// Poner o quitar una presentación en un papel (tocar otra vez la quita).
export function alternarItem(b: BorradorCombo, item: ItemBorrador): BorradorCombo {
  const igual = (i: ItemBorrador) => i.presentacionId === item.presentacionId && i.varianteId === item.varianteId && i.rol === item.rol;
  return { ...b, items: b.items.some(igual) ? b.items.filter((i) => !igual(i)) : [...b.items, item] };
}
