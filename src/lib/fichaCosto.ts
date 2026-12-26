/**
 * fichaCosto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras de la ficha del producto para quien ve costos:
 *            el resumen de arriba (existencia, costo, precio, ganancia) y
 *            la tabla de presentaciones con costo, precio y ganancia.
 *
 * POR QUÉ EXISTE: El cliente pidió (17-dic-2026) una ficha «más
 *            estructurada» donde se vea de una vez qué hay y cuánto cuesta.
 *            Un costo sin existencia ni compra es el estimado (45).
 *
 * DEPENDE DE: lib/cifrasDetalle.ts, lib/margen.ts, lib/inventario.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/productos/ficha/*
 * ---------------------------------------------------------------
 */
import { cifraExistencia, type CifraFranja } from '@/lib/cifrasDetalle';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreBase } from '@/lib/inventario';
import { margenDe, type Margen } from '@/lib/margen';
import type { FichaProducto } from '@/types/precios';

export interface FilaPresentacion {
  id: string;
  nombre: string;
  factor: number;
  costo: number;
  precio: number | null;
  margen: Margen | null;
  codigos: number;
}

export const totalFicha = (f: FichaProducto) => f.existencia.reduce((t, x) => t + x.cantidad, 0);

/** Sin existencia y sin ninguna compra: el costo que hay es el que se escribió a mano. */
export const costoEstimado = (f: FichaProducto) => totalFicha(f) === 0 && f.costo.ultimo === 0 && f.costo.promedio > 0;

// La unidad base: la existencia se cuenta en ella, así que ni se elimina ni cambia de contenido (51 y 52).
export const esUnidadBase = (filas: FilaPresentacion[], f: FilaPresentacion) =>
  f.factor === 1 && !filas.some((x) => x.id !== f.id && x.factor === 1);

export const sePuedeEliminar = (filas: FilaPresentacion[], f: FilaPresentacion) =>
  filas.length > 1 && !esUnidadBase(filas, f);

export function filasPresentaciones(f: FichaProducto): FilaPresentacion[] {
  return f.producto.presentaciones.map((p) => {
    const costo = Math.round(f.costo.promedio * p.factor * 100) / 100;
    return { id: p.id, nombre: p.nombre, factor: p.factor, costo, precio: p.precio, margen: margenDe(p.precio, costo), codigos: p.codigos.length };
  });
}

function cifraCosto(f: FichaProducto): CifraFranja {
  const base = nombreBase(f.producto).toLowerCase();
  if (f.costo.promedio <= 0) return { texto: `Costo por ${base}`, valor: 'Sin costo', tono: 'atender', nota: 'Ingrese un costo estimado o registre una compra' };
  if (costoEstimado(f)) return { texto: `Costo por ${base}`, valor: formatCurrency(f.costo.promedio), nota: 'Estimado: la primera compra lo reemplaza' };
  const subio = f.costo.ultimo > f.costo.promedio;
  return {
    texto: `Costo por ${base}`, valor: formatCurrency(f.costo.promedio), tono: subio ? 'atender' : 'normal',
    nota: `Promedio · última compra ${formatCurrency(f.costo.ultimo)}${subio ? ' (subió)' : ''}`,
  };
}

// La presentación más chica es la que se compara: precio y ganancia por unidad.
function cifrasPrecio(f: FichaProducto): CifraFranja[] {
  const [menor] = filasPresentaciones(f);
  if (!menor) return [];
  if (menor.precio === null) return [{ texto: `Precio por ${menor.nombre.toLowerCase()}`, valor: 'Sin precio', tono: 'atender', nota: 'No se puede vender' }];
  const m = menor.margen;
  const ganancia: CifraFranja = !m
    ? { texto: 'Ganancia', valor: '—', tono: 'apagado', nota: 'Falta el costo' }
    : { texto: 'Ganancia', valor: `${formatCurrency(m.ganancia)} (${m.porcentaje}%)`, tono: m.estado === 'bien' ? 'favor' : 'atender', nota: m.estado === 'pierde' ? 'Se vende por debajo del costo' : m.estado === 'bajo' ? 'Margen bajo' : `Por ${menor.nombre.toLowerCase()}` };
  return [{ texto: `Precio por ${menor.nombre.toLowerCase()}`, valor: formatCurrency(menor.precio) }, ganancia];
}

export function cifrasConCosto(f: FichaProducto): CifraFranja[] {
  const hay = cifraExistencia(f);
  const donde = f.existencia.map((x) => `${x.ubicacion}: ${x.cantidad}`).join(' · ');
  return [{ ...hay, nota: hay.nota ?? (donde || undefined) }, cifraCosto(f), ...cifrasPrecio(f)];
}
