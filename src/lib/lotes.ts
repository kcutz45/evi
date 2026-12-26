/**
 * lotes.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: El lote "pendiente": cómo se nombra al recibir sin tiempo
 *            de anotarlo y cómo se reconoce y se muestra después.
 *
 * POR QUÉ EXISTE: La base exige lote si el producto controla
 *            vencimiento. Con un código temporal PEND-… la mercadería
 *            entra igual y bodega lo completa en "Lotes pendientes"
 *            (19_rpc_lotes_pendientes.sql).
 *
 * DEPENDE DE: lib/inventario.ts
 * USADO EN:   lib/recepcion.ts, app/(erp)/inventario/lotes-pendientes, ficha del producto (pestaña Lotes)
 * ---------------------------------------------------------------
 */
import { nombreBase } from '@/lib/inventario';
import { porSabor } from '@/lib/sabores';
import type { LotePendiente } from '@/types/compras';
import type { DatosInventario, LoteExistencia } from '@/types/inventario';
import { nuevoUuid } from '@/lib/uuid';

export const PREFIJO_PENDIENTE = 'PEND-';

// Único por producto: la base no deja dos lotes con el mismo código.
export const codigoLotePendiente = () => `${PREFIJO_PENDIENTE}${nuevoUuid().slice(0, 8).toUpperCase()}`;

export const esLotePendiente = (codigo: string | null | undefined) => !!codigo?.startsWith(PREFIJO_PENDIENTE);

// "Pendiente" en vez de "PEND-3F9A1C2B".
export const nombreLote = (codigo: string) => (esLotePendiente(codigo) ? 'Pendiente' : codigo);

// Los lotes PEND-… con existencia, con nombres para la pantalla.
export function lotesPendientes(datos: DatosInventario): LotePendiente[] {
  const porVariante = porSabor(datos.productos);
  const ubicacion = new Map(datos.ubicaciones.map((u) => [u.id, u.nombre]));
  return datos.lotes.filter((l) => esLotePendiente(l.codigo)).map((l) => {
    const p = porVariante.get(l.variantId);
    return {
      id: l.id, producto: p?.nombre ?? '', ubicacion: ubicacion.get(l.ubicacionId) ?? '',
      cantidad: l.cantidad, base: p ? nombreBase(p).toLowerCase() : '',
    };
  });
}

// Un renglón por lote y ubicación: varios «Pendiente» en la misma bodega
// con la misma fecha se suman en vez de repetirse.
export interface GrupoLote { clave: string; nombre: string; ubicacionId: string; vence: string | null; cantidad: number; vencido: boolean }

export function agruparLotes(lotes: LoteExistencia[], hoy: string): GrupoLote[] {
  const grupos = new Map<string, GrupoLote>();
  for (const l of lotes) {
    const nombre = nombreLote(l.codigo);
    const clave = `${nombre}|${l.ubicacionId}|${l.vence ?? ''}`;
    const g = grupos.get(clave);
    if (g) g.cantidad += l.cantidad;
    else grupos.set(clave, { clave, nombre, ubicacionId: l.ubicacionId, vence: l.vence, cantidad: l.cantidad, vencido: !!l.vence && l.vence < hoy });
  }
  // El que vence primero, arriba; los que no vencen, al final.
  return [...grupos.values()].sort((a, b) => (a.vence ?? '9999').localeCompare(b.vence ?? '9999'));
}
