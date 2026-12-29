/**
 * facturas.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas de la compra registrada sobre una recepción: qué
 *            documento trae (factura, recibo o nada), separar el IVA del
 *            total del papel, qué falta, cuándo vence, cómo se muestra el
 *            número y el payload de confirm_supplier_invoice.
 *
 * POR QUÉ EXISTE: Registrar la compra tiene que ser casi un toque: el
 *            total ya viene de lo que anotó bodega, el número se puede
 *            dejar para después (PEND-…) y de contado se paga ahí mismo.
 *            La base quiere subtotal sin IVA, descuento, IVA y total que
 *            cuadren al centavo: se calcula en centavos enteros.
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts, lib/dates.ts, date-fns
 * USADO EN:   hooks/useCompra.ts, services/erp/facturaService.ts,
 *             components/erp/compras/*
 * ---------------------------------------------------------------
 */
import { addDays, format, parseISO } from 'date-fns';
import { TASA_IVA } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { AVISO_COMA, comaMalPuesta, leerMonto } from '@/lib/formatCurrency';
import type { Proveedor, Recepcion } from '@/types/compras';
import type { DatosCompra, TipoDocumento } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';
import { nuevoUuid } from '@/lib/uuid';

const CENTAVOS = 100;
export const PREFIJO_SIN_NUMERO = 'PEND-';
const LARGO_CLAVE = 8;

export const TEXTO_TIPO: Record<TipoDocumento, string> = { factura: 'Factura', recibo: 'Recibo', sin_documento: 'Sin documento' };

// Fecha + días de crédito del proveedor (0 = de contado).
export const venceSugerido = (fecha: string, dias: number) => (fecha ? format(addDays(parseISO(fecha), dias), 'yyyy-MM-dd') : '');

// Lo acordado al pedir manda sobre los días del proveedor; una fecha que ya pasó vence hoy.
export function plazoInicial(hoy: string, dias: number, acordado?: string | null): { credito: boolean; vence: string } {
  if (acordado) return { credito: true, vence: acordado < hoy ? hoy : acordado };
  return { credito: acordado === undefined && dias > 0, vence: venceSugerido(hoy, dias) };
}

const sumar = (xs: number[]) => Math.round(xs.reduce((t, x) => t + x, 0) * CENTAVOS) / CENTAVOS;
// Como en el papel (con IVA si toca) y lo guardado sin IVA.
export const valorDe = (recepciones: Recepcion[]) => sumar(recepciones.map((r) => r.valor));
export const sinFactura = (recepciones: Recepcion[], proveedorId?: string) =>
  recepciones.filter((r) => !r.facturada && (!proveedorId || r.proveedorId === proveedorId));

// Arranca con lo que casi siempre es: el documento que da el proveedor, el
// total que anotó bodega y de contado o al crédito según sus días.
export function datosCompraIniciales(p: Proveedor | undefined, recepciones: Recepcion[], acordado?: string | null): DatosCompra {
  const hoy = hoyGT();
  const dias = p?.diasCredito ?? 0;
  return {
    tipo: p?.documento === 'sin_factura' ? 'recibo' : 'factura', serie: '', numero: '', fecha: hoy,
    total: valorDe(recepciones).toFixed(2), descuento: '', ...plazoInicial(hoy, dias, acordado), venceAuto: !acordado,
  };
}

export interface MontosCompra {
  subtotal: number;
  descuento: number;
  iva: number;
  total: number;
}

// Del papel (con IVA) a lo que guarda la base. Solo la factura de régimen
// general trae IVA que se separa; recibos y pequeño contribuyente, no.
export function montosCompra(d: DatosCompra, separa: boolean): MontosCompra {
  const total = Math.round((leerMonto(d.total) ?? 0) * CENTAVOS);
  const descuentoPapel = d.tipo === 'factura' ? Math.round((leerMonto(d.descuento) ?? 0) * CENTAVOS) : 0;
  const divisor = separa ? 1 + TASA_IVA : 1;
  const iva = separa ? Math.round(total - total / divisor) : 0;
  const descuento = Math.round(descuentoPapel / divisor);
  const q = (c: number) => c / CENTAVOS;
  return { subtotal: q(total - iva + descuento), descuento: q(descuento), iva: q(iva), total: q(total) };
}

// Qué le falta a la compra; null = lista. El número puede quedar vacío.
export function faltaEnCompra(d: DatosCompra): string | null {
  if (comaMalPuesta(d.total) || comaMalPuesta(d.descuento)) return AVISO_COMA;
  if (!leerMonto(d.total)) return 'Ingrese el total del comprobante (solo números, ej. 8800.00).';
  if (d.descuento.trim() && leerMonto(d.descuento) === null) return 'El descuento va solo con números, o déjelo vacío.';
  if (!d.fecha || d.fecha > hoyGT()) return 'Revise la fecha: no puede ser de un día que no ha llegado.';
  if (d.credito && (!d.vence || d.vence < d.fecha)) return 'La fecha de pago no puede ser antes de la fecha de la compra.';
  return null;
}

// "A1B2-123", "123", "Recibo 101, 102", "Sin documento (R-000003)".
export function numeroDocumento(tipo: TipoDocumento, serie: string, numero: string): string {
  if (numero.startsWith(PREFIJO_SIN_NUMERO)) return `${TEXTO_TIPO[tipo]} sin número`;
  if (tipo === 'recibo') return `Recibo ${numero}`;
  if (tipo === 'sin_documento') return `Sin documento (${numero})`;
  return serie ? `${serie}-${numero}` : numero;
}

// Se crea una vez por pantalla: si se reintenta, el payload es el mismo.
export const numeroPendiente = () => `${PREFIJO_SIN_NUMERO}${nuevoUuid().slice(0, LARGO_CLAVE).toUpperCase()}`;

// Sin número: PEND-… para anotarlo después. Sin documento: el de la recepción.
// Solo hace falta el id y el número (la compra directa no tiene la lista completa).
type RecepcionDoc = Pick<Recepcion, 'id' | 'numero'>;

function numeroParaGuardar(d: DatosCompra, recepciones: RecepcionDoc[], pendiente: string): string {
  if (d.tipo === 'sin_documento') return recepciones.map((r) => r.numero).join(', ');
  return d.numero.trim() || pendiente;
}

// p_payload como lo espera 21_compra_simple.sql.
export function aPayloadCompra(proveedorId: string, recepciones: RecepcionDoc[], d: DatosCompra, separa: boolean, pendiente: string): Json {
  const m = montosCompra(d, separa);
  return {
    supplier_id: proveedorId, receipt_ids: recepciones.map((r) => r.id), doc_kind: d.tipo,
    fel_series: d.tipo === 'factura' ? d.serie.trim().toUpperCase() : '', fel_number: numeroParaGuardar(d, recepciones, pendiente),
    invoice_date: d.fecha, due_date: d.credito ? d.vence : d.fecha,
    subtotal: m.subtotal, discount: m.descuento, vat: m.iva, total: m.total,
  };
}
