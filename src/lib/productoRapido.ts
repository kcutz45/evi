/**
 * productoRapido.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Revisa la hoja «Producto nuevo» de la compra directa y la
 *            convierte en el producto que se manda a create_product:
 *            nombre, cómo se compra (caja de 24, fardo de 12…), precio de
 *            venta y mínimo. El costo se queda en la línea de la compra.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) que al comprar algo que
 *            nunca se había vendido se pueda crear ahí mismo y que el costo
 *            quede guardado de una vez. La ficha completa se llena después
 *            en Productos.
 *
 * DEPENDE DE: lib/formatCurrency.ts, types/catalogo.ts
 * USADO EN:   hooks/useProductoRapido.ts
 * ---------------------------------------------------------------
 */
import { leerMonto, leerNumero } from '@/lib/formatCurrency';
import type { NuevoProducto } from '@/types/catalogo';

export interface FormaProductoRapido {
  nombre: string;
  // Cómo lo trae el proveedor: «Caja», «Fardo»; vacío = se compra por unidad.
  presentacion: string;
  // Cuántas unidades trae esa presentación.
  factor: string;
  // Lo que costó cada presentación (con IVA, como dice el papel).
  costo: string;
  // Precio de venta de una unidad (opcional).
  precio: string;
  minimo: string;
}

export const FORMA_PRODUCTO_RAPIDO: FormaProductoRapido = { nombre: '', presentacion: '', factor: '', costo: '', precio: '', minimo: '' };

/** Un nombre de producto necesita al menos 2 letras para encontrarse después. */
const LARGO_MINIMO_NOMBRE = 2;
/** Una caja o fardo trae al menos 2 unidades; si trae 1, es la unidad misma. */
const FACTOR_MINIMO = 2;

export type Faltas = Partial<Record<keyof FormaProductoRapido, string>>;

export function faltasProductoRapido(f: FormaProductoRapido): Faltas {
  const faltas: Faltas = {};
  if (f.nombre.trim().length < LARGO_MINIMO_NOMBRE) faltas.nombre = 'Escribí el nombre del producto.';
  if (f.presentacion.trim()) {
    const n = leerNumero(f.factor);
    if (!n || !Number.isInteger(n) || n < FACTOR_MINIMO) faltas.factor = 'Escribí cuántas unidades trae (2 o más).';
  }
  if (!leerMonto(f.costo)) faltas.costo = 'Escribí cuánto te costó.';
  if (f.precio.trim() && !leerMonto(f.precio)) faltas.precio = 'Escribí un precio como 12.50.';
  if (f.minimo.trim() && leerNumero(f.minimo) === null) faltas.minimo = 'Escribí un número.';
  return faltas;
}

/** Siempre lleva «Unidad»; si se compra en caja o fardo, también esa presentación. */
export function aNuevoProducto(f: FormaProductoRapido): NuevoProducto {
  const precio = leerMonto(f.precio) ?? undefined;
  const presentaciones = [{ nombre: 'Unidad', factor: 1, precio }];
  if (f.presentacion.trim()) presentaciones.push({ nombre: f.presentacion.trim(), factor: leerNumero(f.factor) ?? 1, precio: undefined });
  return {
    tipo: 'presentacion', nombre: f.nombre.trim(), unidad: 'unidad',
    minimo: leerNumero(f.minimo) ?? 0, controlaVencimiento: false, presentaciones,
  };
}

/** Nombre de la presentación en la que se compró (para elegirla en la línea). */
export const presentacionComprada = (f: FormaProductoRapido) => f.presentacion.trim() || 'Unidad';
