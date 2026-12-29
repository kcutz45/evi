/**
 * recepcion.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de la recepción de mercadería: qué le falta a cada
 *            línea pagada y a sus bonificaciones, los avisos de costo, el
 *            lote pendiente y el payload de confirm_purchase_receipt.
 *
 * POR QUÉ EXISTE: Así se recibe en la tienda: "100 fardos de Coca Jumbo a
 *            Q88 y, por eso, 2 bandejas de Coca desechable de
 *            bonificación". Lo pagado lleva costo; lo bonificado entra a
 *            Q0 (el mismo producto u otro). Si el lote no da tiempo, queda
 *            pendiente y bodega lo completa después
 *            (19_rpc_lotes_pendientes.sql). El costo se anota como viene
 *            en el papel (con IVA); si el proveedor es régimen general, a
 *            la base va sin IVA (el costo real del inventario).
 *
 * DEPENDE DE: lib/inventarioInicial.ts, lib/formatCurrency.ts, lib/lotes.ts, lib/sabores.ts
 * USADO EN:   hooks/useRecepcion.ts, components/erp/compras/recepcion/*
 * ---------------------------------------------------------------
 */
import { nombrePresentable } from '@/lib/catalogo';
import { CAMBIO_COSTO_AVISO, TASA_IVA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { AVISO_COMA, comaMalPuesta, formatCurrency, leerMonto, leerNumero } from '@/lib/formatCurrency';
import { lineaNueva } from '@/lib/inventarioInicial';
import { codigoLotePendiente } from '@/lib/lotes';
import { conSabores, varianteDe } from '@/lib/sabores';
import type { PresentacionProducto, Producto } from '@/types/catalogo';
import type { Bonificacion, LineaRecepcion, PasoRecepcion } from '@/types/compras';
import type { Existencia } from '@/types/inventario';
import type { Json } from '@/types/supabaseErp';
import { nuevoUuid } from '@/lib/uuid';

// Lo que dice el riel de pasos.
export const TITULO_PASO_RECEPCION: Record<PasoRecepcion, { nombre: string; ayuda: string }> = {
  proveedor: { nombre: 'Proveedor', ayuda: 'Quién vendió la mercadería' },
  donde: { nombre: 'Lugar de recepción', ayuda: 'Tienda o bodega' },
  productos: { nombre: 'Productos recibidos', ayuda: 'Cantidades y costos' },
  pago: { nombre: 'Documento y pago', ayuda: 'Comprobante y forma de pago' },
  revisar: { nombre: 'Revisar y guardar', ayuda: 'Ingreso al inventario' },
  armar: { nombre: 'Armar', ayuda: 'Proveedor y productos' },
  confirmar: { nombre: 'Confirmar', ayuda: 'Recepción, pago y confirmación' },
};

// Lote y fecha: lo que comparten la línea pagada y la bonificación.
type ConLote = { productoId: string; presentacionId: string; varianteId?: string; cantidad: string; lote: string; vence: string };

const leer = leerNumero;

export const presentacionDe = (l: { presentacionId: string }, p: Producto): PresentacionProducto | undefined =>
  p.presentaciones.find((x) => x.id === l.presentacionId);

// Se recibe por fardo o caja: la presentación más grande, salvo que se escaneó otra.
const masGrande = (p: Producto) => [...p.presentaciones].sort((a, b) => b.factor - a.factor)[0]?.id ?? '';

// Lo que se anota trae IVA si el proveedor es régimen general.
// Solo para leer lo guardado antes de 65_costo_como_factura.sql: al régimen general se le
// quitaba el IVA. Lo nuevo (talCual) ya está como lo dice el documento.
export const factorGuardado = (general: boolean, talCual: boolean) => (general && !talCual ? 1 + TASA_IVA : 1);

// Costo por unidad base para comparar con lo que se anota: el del último
// comprobante (papel) o, sin compras, el promedio tal cual. No se le suma
// IVA al promedio: el de inventario inicial o pequeño contribuyente ya lo
// trae y el resultado salía con IVA doble.
const costoBase = (existencia: Existencia | undefined, papel: number | undefined) =>
  papel ?? (existencia && existencia.costo > 0 ? existencia.costo : 0);

// Costo sugerido de la presentación, con 2 decimales; '' si no hay.
export function costoSugerido(producto: Producto, presentacionId: string, existencia: Existencia | undefined, papel: number | undefined): string {
  const factor = producto.presentaciones.find((p) => p.id === presentacionId)?.factor ?? 1;
  const base = costoBase(existencia, papel);
  return base > 0 ? (base * factor).toFixed(2) : '';
}

// La línea nueva ya trae el costo de la última vez: casi siempre es el mismo.
export function lineaRecepcion(p: Producto, existencia: Existencia | undefined, papel: number | undefined, presentacionId?: string): LineaRecepcion {
  const base = lineaNueva(p, presentacionId ?? masGrande(p));
  return { ...base, bonificaciones: [], costo: costoSugerido(p, base.presentacionId, existencia, papel), costoAuto: true };
}

// «Lo mismo» trae el sabor de la línea pagada (la bonificación suele ser del mismo).
export const bonificacionNueva = (p: Producto, presentacionId?: string, varianteId?: string): Bonificacion =>
  ({ clave: nuevoUuid(), productoId: p.id, presentacionId: presentacionId ?? masGrande(p), varianteId, cantidad: '1', lote: '', vence: '' });

export const subtotalRecepcion = (l: LineaRecepcion) => Math.round((leer(l.cantidad) ?? 0) * (leerMonto(l.costo) ?? 0) * 100) / 100;
export const lotePendiente = (l: ConLote, p: Producto) => p.vence && !l.lote.trim() && !l.vence;

// Cantidad entera (salvo peso), lote y fecha juntos o los dos vacíos, fecha que no pasó.
function faltaComun(l: ConLote, producto: Producto, sinCantidad: string): string | null {
  const cantidad = leer(l.cantidad);
  if (conSabores(producto) && !producto.sabores.some((s) => s.id === l.varianteId)) return 'Seleccione qué sabor es.';
  if (comaMalPuesta(l.cantidad)) return AVISO_COMA;
  if (cantidad === null) return sinCantidad;
  if (producto.tipo !== 'peso' && !Number.isInteger(cantidad)) return 'Solo cantidades enteras. Para unidades sueltas, use la presentación menor.';
  if (producto.vence && !l.lote.trim() !== !l.vence) return 'Ingrese lote y vencimiento, o deje ambos vacíos para completarlos después.';
  if (l.vence && l.vence < hoyGT()) return 'Esa fecha ya pasó: lo vencido no entra al inventario.';
  return null;
}

// Qué le falta a la línea o a una de sus bonificaciones (no deja seguir); null = lista.
// pedir: la línea es de un pedido (otros textos; sin lote).
export function faltaEnRecepcion(l: LineaRecepcion, porId: Map<string, Producto>, pedir = false): string | null {
  const producto = porId.get(l.productoId);
  if (!producto) return 'Ese producto ya no existe.';
  const costo = leerMonto(l.costo);
  const propia = faltaComun(l, producto, pedir ? 'Ingrese la cantidad.' : 'Ingrese la cantidad recibida.')
    ?? (comaMalPuesta(l.costo) ? AVISO_COMA : null)
    ?? (costo === null || costo <= 0 ? 'Ingrese un costo mayor a Q0.00 (lo gratis va en Bonificación).' : null);
  if (propia) return propia;
  for (const b of l.bonificaciones) {
    const p = porId.get(b.productoId);
    const falta = p ? faltaComun(b, p, pedir ? 'Ingrese la cantidad de bonificación.' : 'Ingrese la cantidad de bonificación recibida.') : 'Ese producto ya no existe.';
    if (falta) return `Bonificación${p ? ` (${p.nombre})` : ''}: ${falta}`;
  }
  return null;
}

// El costo comparado con el promedio que ya hay, y contra el precio de venta.
export function avisosRecepcion(l: LineaRecepcion, producto: Producto, existencia: Existencia | undefined, papel: number | undefined): string[] {
  const pres = presentacionDe(l, producto);
  const costo = leerMonto(l.costo);
  if (!pres || costo === null) return [];
  const avisos: string[] = [];
  const antes = costoBase(existencia, papel) * pres.factor;
  if (antes > 0 && Math.abs(costo - antes) / antes > CAMBIO_COSTO_AVISO) {
    avisos.push(`El costo por ${nombrePresentable(pres.nombre).toLowerCase()} cambió de ${formatCurrency(antes)} a ${formatCurrency(costo)}.`);
  }
  if (pres.precio && costo >= pres.precio) avisos.push(`El costo (${formatCurrency(costo)}) iguala o supera el precio de venta (${formatCurrency(pres.precio)}).`);
  return avisos;
}

export const totalRecepcion = (lineas: LineaRecepcion[]) => Math.round(lineas.reduce((t, l) => t + subtotalRecepcion(l), 0) * 100) / 100;

function aLineaBase(l: ConLote, porId: Map<string, Producto>) {
  const producto = porId.get(l.productoId);
  const lote = producto && lotePendiente(l, producto) ? codigoLotePendiente() : l.lote.trim().toUpperCase() || null;
  return {
    presentation_id: l.presentacionId, variant_id: varianteDe(producto, l.varianteId), quantity: leer(l.cantidad) ?? 0,
    lot_code: lote, expiry_date: l.vence || null,
  };
}

// Cuenta para el pedido solo si sigue con la presentación y el sabor pedidos (la base lo exige).
const lineaDelPedido = (l: Pick<LineaRecepcion, 'pedido' | 'presentacionId' | 'varianteId'>) =>
  (l.pedido && l.pedido.presentacionId === l.presentacionId && (!l.pedido.varianteId || l.pedido.varianteId === l.varianteId)
    ? { order_line_id: l.pedido.lineaId } : {});

// Cada línea pagada y cada bonificación (a Q0) van como líneas de la recepción.
// La base recibe cantidad y costo POR PRESENTACIÓN, tal como lo dice el documento.
// pedidoId: la entrega es de ese pedido (las bonificaciones no cuentan para él).
export function aPayloadRecepcion(proveedorId: string, ubicacionId: string, lineas: LineaRecepcion[], productos: Producto[], pedidoId: string | null = null): Json {
  const porId = new Map(productos.map((p) => [p.id, p]));
  return {
    supplier_id: proveedorId,
    location_id: ubicacionId,
    ...(pedidoId ? { order_id: pedidoId } : {}),
    lines: lineas.flatMap((l) => [
      { ...aLineaBase(l, porId), unit_cost: leerMonto(l.costo) ?? 0, cost_as_paid: true, is_bonus: false, ...(pedidoId ? lineaDelPedido(l) : {}) },
      ...l.bonificaciones.map((b) => ({ ...aLineaBase(b, porId), unit_cost: 0, cost_as_paid: true, is_bonus: true, ...(pedidoId ? lineaDelPedido(b) : {}) })),
    ]),
  };
}
