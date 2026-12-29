/**
 * cotizar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Pasar un producto del ticket a la lista del día y de la lista al ticket.
 *
 * POR QUÉ EXISTE: Reglas puras: solo cuenta como cotización el costo que se escribió, no el que sugiere la app.
 *
 * DEPENDE DE: lib/recepcion.ts, lib/sabores.ts, lib/formatCurrency.ts
 * USADO EN:   hooks/useCotizar.ts, components/erp/compras/comprar/ListaDelDia.tsx
 * ---------------------------------------------------------------
 */

import { leerMonto, leerNumero } from '@/lib/formatCurrency';
import { lineaRecepcion } from '@/lib/recepcion';
import { conSabores, porSabor, varianteDe } from '@/lib/sabores';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import type { Cotizacion, CostoCotizado } from '@/types/cotizar';
import type { DatosInventario } from '@/types/inventario';
import type { Json } from '@/types/supabaseErp';

export interface PorCotizar {
  cotizacion: Cotizacion;
  producto: Producto;
  // null: la presentación cambió después de anotarlo.
  presentacion: PresentacionProducto | null;
}

/** Lo que se manda a la base; null si falta la cantidad o elegir el sabor. */
export function itemsPorCotizar(lineas: LineaRecepcion[], p: Producto): Json | null {
  const items = lineas.map((l) => {
    const costo = l.costoAuto ? null : leerMonto(l.costo);
    return { presentation_id: l.presentacionId, variant_id: varianteDe(p, l.varianteId), quantity: leerNumero(l.cantidad) ?? 0, ...(costo ? { unit_cost: costo } : {}) };
  });
  return items.every((x) => x.variant_id && x.quantity > 0) ? items : null;
}

/** Lo pendiente que todavía no está en el ticket. */
export function listaDelDia(cotizaciones: Cotizacion[], productos: Producto[], lineas: LineaRecepcion[]): PorCotizar[] {
  const porVariante = porSabor(productos);
  const puestos = new Set(lineas.map((l) => varianteDe(porVariante.get(l.varianteId ?? '') ?? productos.find((p) => p.id === l.productoId), l.varianteId)));
  return cotizaciones.flatMap((cotizacion) => {
    const producto = porVariante.get(cotizacion.varianteId);
    if (!producto || puestos.has(cotizacion.varianteId)) return [];
    return [{ cotizacion, producto, presentacion: producto.presentaciones.find((x) => x.id === cotizacion.presentacionId) ?? null }];
  });
}

/** El renglón del ticket, con el costo que ya había dado este proveedor. */
export function lineaCotizada({ cotizacion: c, producto, presentacion }: PorCotizar, datos: DatosInventario, papel: Map<string, number>, proveedorId: string): LineaRecepcion {
  const base = lineaRecepcion(producto, datos.existencias.find((e) => e.producto.id === producto.id), papel.get(producto.id), presentacion?.id);
  const dado = presentacion && c.costos.find((x) => x.proveedorId === proveedorId);
  return {
    ...base,
    // Sin sabores no se marca: así se junta con el mismo producto agregado desde el buscador.
    ...(conSabores(producto) ? { varianteId: c.varianteId } : {}),
    ...(presentacion ? { cantidad: String(c.cantidad) } : {}),
    ...(dado ? { costo: dado.costo.toFixed(2), costoAuto: false } : {}),
  };
}

/** Lo que dieron otros proveedores por ese mismo renglón. */
export function cotizadoPorOtros(cotizaciones: Cotizacion[], l: LineaRecepcion, p: Producto, proveedorId: string): CostoCotizado[] {
  const c = cotizaciones.find((x) => x.presentacionId === l.presentacionId && x.varianteId === varianteDe(p, l.varianteId));
  return c?.costos.filter((x) => x.proveedorId !== proveedorId) ?? [];
}
