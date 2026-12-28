/**
 * textoVenta.ts
 *
 * PROPÓSITO:  Escribe una línea de venta con su unidad junto a la cantidad:
 *             «3 u de Jabón», «3 libras de Frijol negro», «3 cajas de Aceite».
 * POR QUÉ EXISTE: «3 × Aceite · Caja» se confunde: no se sabe si son 3 botellas
 *             o 3 cajas (dueño, 26-dic-2026).
 * DEPENDE DE: lib/catalogo.ts, lib/formatCurrency.ts
 * USADO EN:   lib/ticketImpresion.ts, lib/resumenVenta.ts, services/erp/kardexService.ts,
 *             components/erp/vender/ComboEnTicket.tsx
 */
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';

export interface PresentacionVendida {
  nombre: string;
  factor: number;
}

// Lo que se vende por peso, volumen o largo se nombra; una pieza suelta (bola, bolsa, lata) es «u».
const MEDIDA = /(libra|onza|quintal|arroba|kilo|gramo|litro|mililitro|gal[oó]n|metro|yarda)/i;
const SEPARADOR = ' · ';

const esPieza = ({ nombre, factor }: PresentacionVendida) => factor === 1 && !MEDIDA.test(nombre);

// «Caja de 12» → «Caja»: cuánto trae ya va en el precio («por caja de 12»).
const sinNumero = ({ nombre, factor }: PresentacionVendida) => nombrePresentable(nombre).replace(new RegExp(` de ${factor}$`), '');

export function cantidadConUnidad(cantidad: number, pres: PresentacionVendida): string {
  const unidad = esPieza(pres) ? 'u' : enPlural(cantidad, sinNumero(pres)).toLowerCase();
  return `${cantidad.toLocaleString('en-US')} ${unidad}`;
}

export const lineaVendida = (cantidad: number, pres: PresentacionVendida, producto: string) =>
  `${cantidadConUnidad(cantidad, pres)} de ${producto}`;

export const precioConUnidad = (precio: number, pres: PresentacionVendida) =>
  (esPieza(pres) ? `${formatCurrency(precio)} c/u` : `${formatCurrency(precio)} por ${nombrePresentable(pres.nombre).toLowerCase()}`);

// Lo que lleva cada sabor: en la presentación si completa, si no en unidades sueltas.
export const saborVendido = (unidades: number, pres: PresentacionVendida, sabor: string) =>
  (unidades % pres.factor === 0 ? lineaVendida(unidades / pres.factor, pres, sabor) : `${unidades.toLocaleString('en-US')} u de ${sabor}`);

// Un renglón bajo su producto: «5 fardos de 6 × Q88.00» a la izquierda y su monto a la derecha.
export interface RenglonVenta { texto: string; monto: number | null; detalles: string[] }

const cantidadCompleta = (cantidad: number, pres: PresentacionVendida) =>
  `${cantidad.toLocaleString('en-US')} ${enPlural(cantidad, esPieza(pres) ? 'Unidad' : pres.nombre).toLowerCase()}`;

// El espacio fijo mantiene «× Q88.00» junto cuando el papel es angosto.
export const renglonVendido = (cantidad: number, pres: PresentacionVendida, precio: number | null, total: number, detalles: string[]): RenglonVenta => ({
  texto: precio === null ? `${cantidadCompleta(cantidad, pres)}, sin precio` : `${cantidadCompleta(cantidad, pres)} ×\u00a0${formatCurrency(precio)}`,
  monto: precio === null ? null : total, detalles,
});

// La base guarda «Producto · Presentación» en cada línea de venta.
export function partirDescripcion(descripcion: string): { producto: string; presentacion: string } {
  const corte = descripcion.lastIndexOf(SEPARADOR);
  if (corte < 0) return { producto: descripcion, presentacion: 'Unidad' };
  return { producto: descripcion.slice(0, corte), presentacion: descripcion.slice(corte + SEPARADOR.length) };
}
