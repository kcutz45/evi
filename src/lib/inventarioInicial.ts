/**
 * inventarioInicial.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del formulario de inventario inicial: qué le falta
 *            a cada línea (bloquea), qué conviene revisar (avisa), el
 *            costo por unidad base y el payload para la base.
 *
 * POR QUÉ EXISTE: Las pruebas de uso mostraron dónde se equivoca la
 *            gente: cargar dos veces (duplica la existencia), poner el
 *            costo de la unidad en la línea de la caja, contar "2.5"
 *            unidades, fechas ya vencidas. Aquí se detecta antes de
 *            confirmar, que no se puede deshacer.
 *
 * DEPENDE DE: lib/formatCurrency.ts, lib/dates.ts, lib/inventario.ts
 * USADO EN:   hooks/useInventarioInicial.ts, components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import { hoyGT } from '@/lib/dates';
import { formatCurrency, leerMonto, leerNumero } from '@/lib/formatCurrency';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { conSabores, varianteDe } from '@/lib/sabores';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { LineaInicial } from '@/types/inventario';
import type { Json } from '@/types/supabaseErp';
import { nuevoUuid } from '@/lib/uuid';

// Sin presentación elegida (o escaneada), la más chica: así se cuenta lo suelto.
export function lineaNueva(producto: Producto, presentacionId?: string): LineaInicial {
  const chica = [...producto.presentaciones].sort((a, b) => a.factor - b.factor)[0];
  return { clave: nuevoUuid(), productoId: producto.id, presentacionId: presentacionId ?? chica?.id ?? '', cantidad: '', costo: '', lote: '', vence: '' };
}

const leerCantidad = leerNumero;

const presentacionDe = (l: LineaInicial, p: Producto): PresentacionProducto | undefined =>
  p.presentaciones.find((x) => x.id === l.presentacionId);

// Qué le falta a la línea (no deja confirmar); null = lista.
export function faltaEnLinea(l: LineaInicial, producto: Producto | undefined): string | null {
  if (!producto) return 'Ese producto ya no existe.';
  if (conSabores(producto) && !producto.sabores.some((s) => s.id === l.varianteId)) return 'Seleccione qué sabor es.';
  const cantidad = leerCantidad(l.cantidad);
  if (cantidad === null) return 'Ingrese la existencia.';
  // Solo lo que se vende por peso admite decimales (2.5 lb).
  if (producto.tipo !== 'peso' && !Number.isInteger(cantidad)) return 'Solo cantidades enteras. Para unidades sueltas, agregue una línea con la presentación menor.';
  if (leerMonto(l.costo) === null) return 'Ingrese el costo (solo números, ej. 48.50).';
  if (producto.vence && (!l.lote.trim() || !l.vence)) return 'Este producto pide lote y vencimiento.';
  if (l.vence && l.vence < hoyGT()) return 'Esa fecha ya pasó: lo vencido no entra al inventario.';
  return null;
}

// Lo que conviene revisar, sin bloquear.
export function avisosLinea(l: LineaInicial, producto: Producto, yaHay: number, repetido: boolean): string[] {
  const avisos: string[] = [];
  if (yaHay > 0) avisos.push(`Ya hay ${enPresentaciones(yaHay, producto)} en el sistema: esto se suma, no reemplaza.`);
  if (repetido) avisos.push('Producto repetido en otra línea. Verifique la cantidad.');
  const pres = presentacionDe(l, producto);
  const costo = leerMonto(l.costo);
  if (pres?.precio && costo !== null && costo >= pres.precio) {
    avisos.push(`El costo (${formatCurrency(costo)}) iguala o supera el precio de venta (${formatCurrency(pres.precio)}). Verifique que corresponda a la ${pres.nombre.toLowerCase()}.`);
  }
  return avisos;
}

// "= Q2.00 por Bolsa" bajo el costo de una caja: se ve si el costo es de la caja o de la unidad.
export function costoPorBase(l: LineaInicial, producto: Producto): string | null {
  const pres = presentacionDe(l, producto);
  const costo = leerMonto(l.costo);
  if (!pres || pres.factor === 1 || costo === null) return null;
  return `= ${formatCurrency(costo / pres.factor)} por ${nombreBase(producto).toLowerCase()}`;
}

export function subtotalLinea(l: LineaInicial): number {
  return Math.round((leerCantidad(l.cantidad) ?? 0) * (leerMonto(l.costo) ?? 0) * 100) / 100;
}

// Cantidad y costo por presentación → unidad base (lo que guarda el Kardex).
export function aPayloadInicial(ubicacionId: string, lineas: LineaInicial[], productos: Producto[]): Json {
  const porId = new Map(productos.map((p) => [p.id, p]));
  return {
    kind: 'inicial',
    location_id: ubicacionId,
    lines: lineas.map((l) => {
      const producto = porId.get(l.productoId);
      const factor = (producto && presentacionDe(l, producto)?.factor) ?? 1;
      return {
        variant_id: varianteDe(producto, l.varianteId),
        quantity: Math.round((leerCantidad(l.cantidad) ?? 0) * factor * 1000) / 1000,
        unit_cost: Math.round(((leerMonto(l.costo) ?? 0) / factor) * 10000) / 10000,
        lot_code: l.lote.trim() || null,
        expiry_date: l.vence || null,
      };
    }),
  };
}
