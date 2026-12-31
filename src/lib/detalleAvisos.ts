/**
 * detalleAvisos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: De qué se trata cada aviso: los pedidos, facturas, clientes,
 *            productos o autorizaciones que lo forman.
 *
 * POR QUÉ EXISTE: «3 facturas por pagar» no dice cuáles. El dueño quiere ver
 *            el resumen al tocar la notificación y, desde ahí, ir a
 *            resolverla (28-dic-2026).
 *
 * DEPENDE DE: lib/calendarioDia.ts, lib/inventario.ts
 * USADO EN:   hooks/useDetalleAviso.ts, components/erp/notificaciones/HojaNotificaciones.tsx
 * ---------------------------------------------------------------
 */
import { ID_FIJO, type DiaDelCalendario, type EventoCalendario } from '@/lib/calendarioDia';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { textoExistencia } from '@/lib/inventario';
import { rutaProducto, RUTA_PENDIENTES } from '@/lib/routes';
import type { Autorizacion } from '@/types/clientes';
import type { Existencia } from '@/types/inventario';

export interface RenglonAviso { id: string; titulo: string; detalle: string; href: string }

// Qué eventos del calendario forman cada aviso.
const DEL_CALENDARIO: Record<string, (e: EventoCalendario, esHoy: boolean) => boolean> = {
  pagos: (e) => e.tipo === 'pagar' && !e.id.startsWith(ID_FIJO),
  cobros: (e) => e.tipo === 'cobrar' && e.atrasadoDesde !== null,
  atrasados: (e) => e.tipo === 'llega' && e.atrasadoDesde !== null,
  'llegan-hoy': (e, esHoy) => e.tipo === 'llega' && esHoy && e.atrasadoDesde === null,
};

export const saleDelCalendario = (clave: string) => clave in DEL_CALENDARIO;

export function renglonesDeDias(clave: string, dias: DiaDelCalendario[], hoy: string): RenglonAviso[] {
  const sirve = DEL_CALENDARIO[clave];
  if (!sirve) return [];
  return dias.flatMap((d) => d.eventos.filter((e) => sirve(e, d.fecha === hoy)).map((e) => ({
    id: `${d.fecha}-${e.id}`, titulo: e.titulo, href: e.href,
    detalle: `${e.detalle} · ${e.atrasadoDesde ? `desde ${fechaCorta(e.atrasadoDesde, hoy)}` : fechaCorta(d.fecha, hoy)}`,
  })));
}

export const renglonesDeBajos = (existencias: Existencia[]): RenglonAviso[] => existencias.filter((e) => e.bajo).map((e) => ({
  id: e.producto.id, titulo: e.producto.nombre, href: rutaProducto(e.producto.id),
  detalle: e.total > 0 ? `Quedan ${textoExistencia(e.total, e.producto).principal} · mínimo ${e.producto.minimo.toLocaleString('es-GT')}` : 'Agotado',
}));

export const renglonesDeAutorizaciones = (lista: Autorizacion[]): RenglonAviso[] => lista.filter((a) => a.estado === 'pendiente').map((a) => {
  const monto = a.monto ?? a.total;
  return { id: a.id, titulo: a.cuenta ? `Fondos para ${a.cuenta}` : a.cliente ?? a.pidio, href: RUTA_PENDIENTES, detalle: [`La pide ${a.pidio}`, monto === null ? '' : formatCurrency(monto)].filter(Boolean).join(' · ') };
});
