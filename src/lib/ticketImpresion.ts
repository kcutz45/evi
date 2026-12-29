/**
 * ticketImpresion.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lógica pura para anulación de ventas (permisos y motivo)
 *            y armado de comprobantes térmicos de 80 mm tanto al cobrar
 *            en /vender como al reimprimir desde /caja.
 *
 * POR QUÉ EXISTE: Separa el formateo, agrupación de sabores por bodega
 *            y cálculo de vuelto/efectivo recibido en centavos de los
 *            componentes visuales y consultas a Supabase.
 *
 * DEPENDE DE: lib/constants.ts, lib/clientesVenta.ts, lib/formasPago.ts,
 *             lib/formatCurrency.ts, lib/lineasMadre.ts, lib/resumenVenta.ts
 * USADO EN:   services/erp/ticketService.ts, HojaCobro.tsx,
 *             HojaAnularVenta.tsx, HojaTicketVenta.tsx
 * ---------------------------------------------------------------
 */
import { esConsumidorFinal } from '@/lib/clientesVenta';
import { ANULAN_VENTAS, APP_TIME_ZONE, CENTAVOS, MOTIVO_MAXIMO, MOTIVO_MINIMO } from '@/lib/constants';
import { nombreFormaPago } from '@/lib/formasPago';
import type { ResumenPedido } from '@/lib/resumenVenta';
import { lineaVendida, partirDescripcion, saborVendido } from '@/lib/textoVenta';
import { repartirSalidas } from '@/lib/tomarDe';
import { agruparGuardadas, baseDeLinea, type LineaGuardada, type LineaTicket80mm, type LugaresGuardados } from '@/lib/ticketAgrupado';
import type {
  ClienteVenta, PagoVentaPayload, PaymentAllocationRow, PaymentRow, SaleLineComponentRow, SaleLineRow, SaleRow,
} from '@/types/ventas';

export interface EmpresaTicket {
  nombre: string;
  nit: string;
  // Quién está vendiendo: sale en el ticket.
  atiende?: string;
}

export interface PagoTicket80mm {
  metodo: string;
  monto: number;
  referencia?: string | null;
}

export interface DatosTicket80mm {
  empresa: EmpresaTicket;
  numero: string;
  fechaIso: string;
  clienteNombre: string;
  clienteNit: string;
  estado: 'confirmada' | 'anulada';
  motivoAnulacion?: string | null;
  esReimpresion: boolean;
  lineas: LineaTicket80mm[];
  descuento: number;
  total: number;
  pagos: PagoTicket80mm[];
  efectivoRecibido: number | null;
  vuelto: number;
  fiado?: number;
  // Lo que ya había dado al pedir.
  anticipo?: number;
  porRecaudar?: { monto: number; nota: string | null };
  // Es un pedido apartado, todavía no una venta.
  pedido?: { entrega: string; nota: string | null; saldo: number };
}

export const puedeAnularVenta = (esDueno: boolean, roles: string[]): boolean =>
  esDueno || roles.some((r) => ANULAN_VENTAS.includes(r));

export function validarMotivoAnulacionVenta(motivo: string): { ok: true; motivo: string } | { ok: false; error: string } {
  const limpio = motivo.trim();
  if (limpio.length < MOTIVO_MINIMO) {
    return { ok: false, error: `Indique el motivo de anulación (mínimo ${MOTIVO_MINIMO} caracteres).` };
  }
  if (limpio.length > MOTIVO_MAXIMO) {
    return { ok: false, error: `El motivo no puede superar los ${MOTIVO_MAXIMO} caracteres.` };
  }
  return { ok: true, motivo: limpio };
}

const fechaHoraFormatoGT = new Intl.DateTimeFormat('es-GT', {
  timeZone: APP_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit', hour12: true,
});

export const fechaHoraTicketGT = (fechaIso: string): string => fechaHoraFormatoGT.format(new Date(fechaIso));

export function armarTicketDesdeCobro(params: {
  empresa: EmpresaTicket;
  numero: string;
  total: number;
  pagos: PagoVentaPayload[];
  vuelto: number;
  fiado?: number;
  cliente: ClienteVenta | null;
  resumen: ResumenPedido;
  fechaIso?: string;
} & Pick<DatosTicket80mm, 'anticipo' | 'porRecaudar' | 'pedido'>): DatosTicket80mm {
  const { empresa, numero, total, pagos, vuelto, fiado, cliente, resumen, fechaIso, anticipo, porRecaudar, pedido } = params;
  const cf = !cliente || esConsumidorFinal(cliente);
  const efecC = pagos.filter((p) => p.method === 'efectivo').reduce((a, p) => a + Math.round(p.amount * CENTAVOS), 0);
  const vueltoC = Math.round(vuelto * CENTAVOS);
  return {
    empresa,
    numero,
    fechaIso: fechaIso ?? new Date().toISOString(),
    clienteNombre: cf ? 'Consumidor final' : cliente.nombre,
    clienteNit: cf ? 'CF' : cliente.nit,
    estado: 'confirmada',
    esReimpresion: false,
    lineas: resumen.items.map((it) => ({
      titulo: it.titulo,
      detallePrecio: it.precio,
      sabores: it.detalles,
      renglones: it.renglones,
      tomar: it.tomar,
      subtotal: it.monto ?? 0,
    })),
    descuento: 0,
    total,
    pagos: pagos.map((p) => ({ metodo: nombreFormaPago(p.method), monto: p.amount, referencia: p.reference ?? null })),
    efectivoRecibido: efecC > 0 || vueltoC > 0 ? (efecC + vueltoC) / CENTAVOS : null,
    vuelto: vueltoC / CENTAVOS,
    ...(fiado !== undefined && fiado > 0 ? { fiado } : {}),
    ...(anticipo ? { anticipo } : {}), ...(porRecaudar ? { porRecaudar } : {}), ...(pedido ? { pedido } : {}),
  };
}

// El nombre de la variante, si la línea es de una sola y su producto tiene varias.
function saborDeLinea(l: SaleLineRow, nombres: Map<string, string>): string | null {
  const sabor = l.variant_id ? nombres.get(l.variant_id) : undefined;
  return !sabor || sabor === 'Único' || sabor === 'Estándar' || l.description.includes(sabor) ? null : sabor;
}

function saboresDeLineaDetalle(
  linea: SaleLineRow,
  comps: SaleLineComponentRow[],
  nombres: Map<string, string>,
): string[] {
  const pres = { nombre: partirDescripcion(linea.description).presentacion, factor: Number(linea.factor) || 1 };
  if (comps.length > 0) {
    const porSabor = new Map<string, number>();
    for (const c of comps) porSabor.set(c.variant_id, (porSabor.get(c.variant_id) ?? 0) + Number(c.base_qty));
    return Array.from(porSabor.entries())
      .sort(([, a], [, b]) => b - a)
      .map(([vid, base]) => saborVendido(base, pres, nombres.get(vid) ?? 'Sabor'));
  }
  const sabor = saborDeLinea(linea, nombres);
  return sabor ? [lineaVendida(Number(linea.quantity), pres, sabor)] : [];
}

function pagosDeDetalle(venta: Pick<SaleRow, 'status'>, asignaciones: PaymentAllocationRow[], pagos: PaymentRow[]): PagoTicket80mm[] {
  const mapaPagos = new Map(pagos.map((p) => [p.id, p]));
  const esAnulada = venta.status === 'anulada';
  const lista: PagoTicket80mm[] = [];
  for (const a of asignaciones) {
    const p = mapaPagos.get(a.payment_id);
    if (!p || (!esAnulada && p.status === 'anulado')) continue;
    lista.push({ metodo: nombreFormaPago(p.method), monto: Number(a.amount), referencia: p.reference });
  }
  return lista;
}

export type VentaParaTicket = Pick<SaleRow,
  'id' | 'company_id' | 'number' | 'status' | 'customer_nit' | 'customer_name' | 'subtotal' | 'discount' | 'total' | 'confirmed_at' | 'created_at' | 'void_reason'>;

export function armarTicketDesdeDetalle(params: {
  empresa: EmpresaTicket;
  venta: VentaParaTicket;
  lineas: SaleLineRow[];
  componentes: SaleLineComponentRow[];
  nombresVariantes: Map<string, string>;
  asignaciones: PaymentAllocationRow[];
  pagos: PaymentRow[];
  lugares: LugaresGuardados;
}): DatosTicket80mm {
  const { empresa, venta, lineas, componentes, nombresVariantes, asignaciones, pagos, lugares } = params;
  const salidasDe = repartirSalidas(lugares.salidas);
  const compsPorLinea = new Map<string, SaleLineComponentRow[]>();
  for (const c of componentes) compsPorLinea.set(c.sale_line_id, [...(compsPorLinea.get(c.sale_line_id) ?? []), c]);
  const ordenadas = [...lineas].sort((a, b) => a.line_no - b.line_no);
  return {
    empresa,
    numero: venta.number ?? 'Sin número',
    fechaIso: venta.confirmed_at ?? venta.created_at,
    clienteNombre: venta.customer_name,
    clienteNit: venta.customer_nit,
    estado: venta.status === 'anulada' ? 'anulada' : 'confirmada',
    motivoAnulacion: venta.void_reason,
    esReimpresion: true,
    lineas: agruparGuardadas(ordenadas.map((linea): LineaGuardada => ({
      linea, sabor: saborDeLinea(linea, nombresVariantes),
      sabores: saboresDeLineaDetalle(linea, compsPorLinea.get(linea.id) ?? [], nombresVariantes),
      salidas: baseDeLinea(linea, compsPorLinea.get(linea.id) ?? []).flatMap(([v, n]) => salidasDe(v, n)),
    })), { ubicaciones: lugares.ubicaciones, sabor: (v) => nombresVariantes.get(v) ?? '' }),
    descuento: Number(venta.discount),
    total: Number(venta.total),
    pagos: pagosDeDetalle(venta, asignaciones, pagos),
    efectivoRecibido: null,
    vuelto: 0,
  };
}
