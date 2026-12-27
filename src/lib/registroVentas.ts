/**
 * registroVentas.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras del registro de ventas de un día: total
 *            vendido, cuánto por cada forma de pago, lo que falta por
 *            cobrar, y el filtro y la búsqueda de la lista.
 *
 * POR QUÉ EXISTE: En Ventas solo estaba el reporte; el dueño necesita ver
 *            cada venta y cuánto se vendió en el día (27-dic-2026).
 *            Cobrado + por cobrar siempre da el total vendido.
 *
 * DEPENDE DE: lib/formasPago.ts, lib/catalogo.ts, types/historialCaja.ts
 * USADO EN:   services/erp/registroVentasService.ts, components/erp/ventas/*
 * ---------------------------------------------------------------
 */
import { sinTildes } from '@/lib/catalogo';
import { FORMAS_PAGO, nombreFormaPago } from '@/lib/formasPago';
import type { VentaHistorial } from '@/types/historialCaja';
import type { FormaPago } from '@/types/ventas';

export interface PagoVenta { forma: FormaPago; monto: number }

export interface VentaRegistrada extends VentaHistorial {
  pagos: PagoVenta[];
  // Lo que el cliente todavía debe de esta venta.
  saldo: number;
  vendioId: string | null;
}

export type FiltroRegistro = 'todas' | 'credito' | 'anuladas' | FormaPago;

export interface ResumenRegistro { total: number; ventas: number; anuladas: number; porForma: PagoVenta[]; porCobrar: number; aCredito: number }

const redondo = (n: number) => Math.round(n * 100) / 100;

export function resumenRegistro(ventas: readonly VentaRegistrada[]): ResumenRegistro {
  const validas = ventas.filter((v) => v.estado === 'confirmada');
  const pagos = validas.flatMap((v) => v.pagos);
  const porForma = FORMAS_PAGO.map((forma) => ({
    forma, monto: redondo(pagos.filter((p) => p.forma === forma).reduce((t, p) => t + p.monto, 0)),
  })).filter((p) => p.monto > 0);
  return {
    total: redondo(validas.reduce((t, v) => t + v.total, 0)), ventas: validas.length, anuladas: ventas.length - validas.length,
    porForma, porCobrar: redondo(validas.reduce((t, v) => t + v.saldo, 0)), aCredito: validas.filter((v) => v.saldo > 0).length,
  };
}

function cumple(v: VentaRegistrada, filtro: FiltroRegistro): boolean {
  if (filtro === 'todas') return true;
  if (filtro === 'anuladas') return v.estado === 'anulada';
  if (v.estado === 'anulada') return false;
  return filtro === 'credito' ? v.saldo > 0 : v.pagos.some((p) => p.forma === filtro);
}

export function filtrarRegistro(ventas: readonly VentaRegistrada[], filtro: FiltroRegistro, texto: string): VentaRegistrada[] {
  const buscado = sinTildes(texto.trim());
  return ventas.filter((v) => cumple(v, filtro) && sinTildes(`${v.numero ?? ''} ${v.clienteNombre} ${v.clienteNit}`).includes(buscado));
}

// Solo las opciones que tienen alguna venta ese día.
export function opcionesRegistro(r: ResumenRegistro): { valor: FiltroRegistro; texto: string }[] {
  return [
    { valor: 'todas', texto: 'Todas' },
    ...r.porForma.map((p) => ({ valor: p.forma, texto: nombreFormaPago(p.forma) })),
    ...(r.aCredito > 0 ? [{ valor: 'credito' as const, texto: 'Por cobrar' }] : []),
    ...(r.anuladas > 0 ? [{ valor: 'anuladas' as const, texto: 'Anuladas' }] : []),
  ];
}

// «Efectivo, Tarjeta», «Efectivo · Debe» o «Al crédito».
export function textoPago(v: VentaRegistrada): string {
  const formas = [...new Set(v.pagos.map((p) => nombreFormaPago(p.forma)))].join(', ');
  if (v.saldo <= 0) return formas || 'Sin cobro';
  return formas ? `${formas} y crédito` : 'Al crédito';
}
