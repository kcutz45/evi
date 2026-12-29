/**
 * movimientoInventario.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de ajustes, mermas y traslados: quién puede hacer
 *            cada uno, cuánto hay disponible para sacar, qué le falta a cada línea
 *            y el payload para confirm_inventory_document.
 *
 * POR QUÉ EXISTE: La base rechaza sacar más de lo que hay y no toma
 *            lotes vencidos por su cuenta (una merma de "vencido" tiene
 *            que decir qué lote). Aquí se avisa antes, en palabras de la
 *            tienda, en vez de un error al confirmar.
 *
 * DEPENDE DE: lib/catalogo.ts, lib/constants.ts, lib/dates.ts, lib/formatCurrency.ts, lib/inventario.ts
 * USADO EN:   hooks/useMovimientoInventario.ts, components/erp/inventario/*
 * ---------------------------------------------------------------
 */
import { AJUSTAN_INVENTARIO, TRASLADAN_INVENTARIO } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { AVISO_COMA, comaMalPuesta, leerMonto, leerNumero } from '@/lib/formatCurrency';
import { enPlural } from '@/lib/catalogo';
import { conBase, nombreBase } from '@/lib/inventario';
import { conSabores, hayDeSabor, varianteDe } from '@/lib/sabores';
import type { Producto } from '@/types/catalogo';
import type { Existencia, LineaMovimiento, LoteExistencia, TipoMovimiento } from '@/types/inventario';
import type { Json } from '@/types/supabaseErp';
import { nuevoUuid } from '@/lib/uuid';

// Lo que el rol puede hacer (el Dueño todo). Un bodeguero solo traslada.
export function tiposPermitidos(esDueno: boolean, roles: string[]): TipoMovimiento[] {
  const ajusta = esDueno || roles.some((r) => AJUSTAN_INVENTARIO.includes(r));
  const traslada = esDueno || roles.some((r) => TRASLADAN_INVENTARIO.includes(r));
  return [...(ajusta ? (['ajuste', 'merma'] as const) : []), ...(traslada ? (['traslado'] as const) : [])];
}

export const NOMBRE_MOVIMIENTO: Record<TipoMovimiento, string> = { ajuste: 'Ajuste', merma: 'Merma', traslado: 'Traslado' };
// Qué hace cada uno, para quien no conoce la palabra.
export const EXPLICA_MOVIMIENTO: Record<TipoMovimiento, string> = { ajuste: 'Corregir la cantidad', merma: 'Dañado o perdido', traslado: 'Mover a otro lugar' };

// "Vencido" o "Otro: se mojó en la bodega". "Otro" pide detalle.
export function motivoCompleto(motivo: string, detalle: string): string | null {
  const d = detalle.trim();
  if (!motivo || (motivo === 'Otro' && !d)) return null;
  return motivo === 'Otro' ? d : d ? `${motivo}: ${d}` : motivo;
}

export function lineaMovimiento(producto: Producto, presentacionId?: string): LineaMovimiento {
  const chica = [...producto.presentaciones].sort((a, b) => a.factor - b.factor)[0];
  return { clave: nuevoUuid(), productoId: producto.id, presentacionId: presentacionId ?? chica?.id ?? '',
    cantidad: '', direccion: 'salida', costo: '', loteId: '', lote: '', vence: '' };
}

export const saleDeOrigen = (tipo: TipoMovimiento, l: LineaMovimiento) => tipo !== 'ajuste' || l.direccion === 'salida';

const factorDe = (l: LineaMovimiento, p: Producto) => p.presentaciones.find((x) => x.id === l.presentacionId)?.factor ?? 1;

export function cantidadBase(l: LineaMovimiento, p: Producto): number | null {
  const n = leerNumero(l.cantidad);
  return n !== null ? Math.round(n * factorDe(l, p) * 1000) / 1000 : null;
}

// Lo que se puede sacar del origen. Sin lote elegido, la base toma los
// vigentes (ni vencidos ni bloqueados): eso es lo disponible.
export function disponible(l: LineaMovimiento, p: Producto, origen: string, existencia: Existencia | undefined, lotes: LoteExistencia[]): number {
  const v = varianteDe(p, l.varianteId);
  const propios = lotes.filter((x) => x.variantId === v && x.ubicacionId === origen);
  if (l.loteId) return propios.find((x) => x.id === l.loteId)?.cantidad ?? 0;
  if (!p.vence) return hayDeSabor(existencia, l.varianteId, origen);
  const hoy = hoyGT();
  return propios.filter((x) => !x.bloqueado && (!x.vence || x.vence >= hoy)).reduce((t, x) => t + x.cantidad, 0);
}

interface Contexto { tipo: TipoMovimiento; origen: string; nombreOrigen: string; existencia: Existencia | undefined; lotes: LoteExistencia[] }

function faltaEntrada(l: LineaMovimiento, p: Producto): string | null {
  if (l.costo.trim() && leerMonto(l.costo) === null) return 'El costo va solo en números, ej. 48.50 (o déjelo vacío).';
  if (p.vence && (!l.lote.trim() || !l.vence)) return 'Este producto pide lote y vencimiento.';
  if (l.vence && l.vence < hoyGT()) return 'Esa fecha ya pasó: lo vencido no entra al inventario.';
  return null;
}

// Qué le falta a la línea (no deja confirmar); null = lista.
export function faltaEnMovimiento(l: LineaMovimiento, p: Producto | undefined, c: Contexto): string | null {
  if (!p) return 'Ese producto ya no existe.';
  if (conSabores(p) && !p.sabores.some((s) => s.id === l.varianteId)) return 'Seleccione qué sabor es.';
  if (comaMalPuesta(l.cantidad)) return AVISO_COMA;
  const base = cantidadBase(l, p);
  if (base === null) return 'Ingrese la cantidad.';
  if (p.tipo !== 'peso' && !Number.isInteger(leerNumero(l.cantidad))) return 'Se cuentan enteras.';
  if (!saleDeOrigen(c.tipo, l)) return faltaEntrada(l, p);
  const hay = disponible(l, p, c.origen, c.existencia, c.lotes);
  if (base > hay) {
    const hoy = hoyGT();
    const hayVencidos = !l.loteId && c.lotes.some((x) => x.variantId === varianteDe(p, l.varianteId) && x.ubicacionId === c.origen
      && (x.bloqueado || (!!x.vence && x.vence < hoy)));
    const vencidos = hayVencidos ? ' sin incluir lo vencido (para retirarlo, seleccione su lote)' : '';
    return `Solicitó retirar ${base} ${enPlural(base, nombreBase(p).toLowerCase())}, pero en ${c.nombreOrigen} hay ${hay > 0 ? conBase(hay, p) : '0'}${vencidos}.`;
  }
  return null;
}

function lineaPayload(tipo: TipoMovimiento, l: LineaMovimiento, p: Producto | undefined): Json {
  if (!p) return {};
  const sale = saleDeOrigen(tipo, l);
  const costo = leerMonto(l.costo);
  return {
    variant_id: varianteDe(p, l.varianteId),
    quantity: cantidadBase(l, p) ?? 0,
    direction: tipo === 'ajuste' ? l.direccion : null,
    unit_cost: !sale && costo !== null ? Math.round((costo / factorDe(l, p)) * 10000) / 10000 : null,
    lot_id: sale && l.loteId ? l.loteId : null,
    lot_code: !sale && l.lote.trim() ? l.lote.trim() : null,
    expiry_date: !sale && l.vence ? l.vence : null,
  };
}

export function aPayloadMovimiento(tipo: TipoMovimiento, origen: string, destino: string, motivo: string,
  lineas: LineaMovimiento[], productos: Producto[]): Json {
  const porId = new Map(productos.map((p) => [p.id, p]));
  return {
    kind: tipo,
    location_id: origen,
    to_location_id: tipo === 'traslado' ? destino : null,
    reason: motivo,
    lines: lineas.map((l) => lineaPayload(tipo, l, porId.get(l.productoId))),
  };
}

// Cuánto vale la línea (para el resumen antes de confirmar).
export function valorLinea(tipo: TipoMovimiento, l: LineaMovimiento, p: Producto | undefined, costoPromedio: number): number {
  if (!p) return 0;
  const costo = leerMonto(l.costo);
  const unitario = !saleDeOrigen(tipo, l) && costo !== null ? costo / factorDe(l, p) : costoPromedio;
  return Math.round((cantidadBase(l, p) ?? 0) * unitario * 100) / 100;
}

// Merma por "Vencido": la línea nace con el lote vencido del origen y
// todo lo que queda de él (se puede cambiar).
export function sugerirVencido(l: LineaMovimiento, p: Producto, origen: string, lotes: LoteExistencia[]): LineaMovimiento {
  const hoy = hoyGT();
  const lote = lotes.find((x) => x.variantId === varianteDe(p, l.varianteId) && x.ubicacionId === origen && x.cantidad > 0 && !!x.vence && x.vence < hoy);
  if (!lote) return l;
  return { ...l, loteId: lote.id, cantidad: String(Math.round((lote.cantidad / factorDe(l, p)) * 1000) / 1000) };
}
