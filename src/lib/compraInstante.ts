/**
 * compraInstante.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Contrato de datos y funciones puras para diseñar la
 *            «Compra al instante» en un solo flujo (mercadería en sitio
 *            o en ruta + comprobante + pago contado, parcial o crédito).
 *
 * POR QUÉ EXISTE: Punto 80 de docs/ANTIGRAVITY_TAREAS.md y retroalimentación
 *            del dueño (17-dic): documenta qué campos ya existen en
 *            useCompra/useRecepcion y cuáles faltan en BD/RPC.
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/compraInstante/* y /muestra-compra-instante
 * ---------------------------------------------------------------
 */
import { CENTAVOS, TASA_IVA } from '@/lib/constants';
import { formatCurrency } from '@/lib/formatCurrency';

export type TipoCompraInstante = 'en_sitio' | 'en_ruta';
export type ModalidadPagoInstante = 'contado' | 'parcial' | 'credito';
export type TipoCuentaInstante = 'caja' | 'efectivo_calle' | 'banco';
export type MetodoPagoInstante = 'efectivo' | 'transferencia' | 'deposito' | 'cheque' | 'tarjeta';
export type RegimenProveedorInstante = 'general' | 'pequeno';

export interface CuentaInstante {
  id: string;
  nombre: string;
  tipo: TipoCuentaInstante;
  cajaAbierta?: boolean;
  saldoDisponible?: number;
}

export interface LineaInstante {
  id: string;
  producto: string;
  presentacion: string;
  cantidad: number;
  factor: number;
  costoPresentacion: number;
}

export interface DatosCompraInstante {
  tipo: TipoCompraInstante;
  proveedorId: string;
  proveedorNombre: string;
  regimen: RegimenProveedorInstante;
  destinoId: string;
  destinoNombre: string;
  fechaLlegada: string;
  lineas: LineaInstante[];
  modalidadPago: ModalidadPagoInstante;
  cuentaId: string;
  cuentas: CuentaInstante[];
  metodo: MetodoPagoInstante;
  referencia: string;
  montoPagado: string;
  fechaVencimiento: string;
}

export interface TotalesInstante {
  total: number;
  separaIva: boolean;
  iva: number;
  subtotalSinIva: number;
  pagadoHoy: number;
  saldoPendiente: number;
}

export interface ContratoCampoInstante {
  campo: string;
  tipo: string;
  estado: 'existe' | 'falta';
  origenOQueFalta: string;
}

export const TEXTO_METODO_INSTANTE: Record<MetodoPagoInstante, string> = {
  efectivo: 'Efectivo',
  transferencia: 'Transferencia',
  deposito: 'Depósito',
  cheque: 'Cheque',
  tarjeta: 'Tarjeta',
};

export function metodosCuentaInstante(cuenta: CuentaInstante | undefined): MetodoPagoInstante[] {
  if (!cuenta || cuenta.tipo !== 'banco') return ['efectivo'];
  return ['transferencia', 'deposito', 'cheque', 'tarjeta'];
}

export const fechaCorta = (iso: string): string => (iso ? iso.split('-').reverse().join('/') : 'sin fecha');

const redondear = (n: number): number => Math.round(n * CENTAVOS) / CENTAVOS;

export function calcularTotalesInstante(d: DatosCompraInstante): TotalesInstante {
  const total = redondear(d.lineas.reduce((acc, l) => acc + l.cantidad * l.costoPresentacion, 0));
  const separaIva = d.regimen === 'general';
  const subtotalSinIva = separaIva ? redondear(total / (1 + TASA_IVA)) : total;
  const iva = separaIva ? redondear(total - subtotalSinIva) : 0;
  const escrito = Number(d.montoPagado.replace(/,/g, '').trim());
  const monto = Number.isFinite(escrito) ? redondear(Math.max(0, escrito)) : 0;
  const pagadoHoy = d.modalidadPago === 'contado' ? total : d.modalidadPago === 'credito' ? 0 : Math.min(total, monto);
  const saldoPendiente = redondear(Math.max(0, total - pagadoHoy));
  return { total, separaIva, iva, subtotalSinIva, pagadoHoy, saldoPendiente };
}

export function validarPagoInstante(d: DatosCompraInstante): string | null {
  if (d.modalidadPago === 'credito') return d.fechaVencimiento ? null : 'Indicá cuándo vence el crédito.';
  const cuenta = d.cuentas.find((c) => c.id === d.cuentaId);
  if (!cuenta) return 'Elegí de qué cuenta sale el dinero.';
  if (cuenta.tipo === 'caja' && cuenta.cajaAbierta === false) {
    return 'La caja está cerrada: abrí un turno en Caja o elegí otra cuenta (efectivo que llevabas o banco).';
  }
  const t = calcularTotalesInstante(d);
  if (d.modalidadPago === 'parcial') {
    const crudo = Number(d.montoPagado.replace(/,/g, '').trim());
    if (!Number.isFinite(crudo) || crudo <= 0) return 'Escribí cuánto pagaste ahora.';
    if (crudo >= t.total) return `Si pagaste ${formatCurrency(t.total)} o más, elegí «Sí, todo» (o corregí el monto).`;
    if (!d.fechaVencimiento) return 'Indicá cuándo vence el saldo pendiente.';
  }
  if (d.metodo !== 'efectivo' && !d.referencia.trim()) return 'Escribí el número de boleta, transferencia o autorización.';
  return null;
}

export function fraseResumenInstante(d: DatosCompraInstante): string {
  const t = calcularTotalesInstante(d);
  const cuenta = d.cuentas.find((c) => c.id === d.cuentaId);
  const destino = d.tipo === 'en_sitio'
    ? `Entra al inventario de ${d.destinoNombre}`
    : `Va en ruta hacia ${d.destinoNombre} (llega ${fechaCorta(d.fechaLlegada)})`;
  if (d.modalidadPago === 'credito') {
    return `${destino}, no se paga ahora y queda un saldo de ${formatCurrency(t.total)} por pagar (vence ${fechaCorta(d.fechaVencimiento)}).`;
  }
  const medio = TEXTO_METODO_INSTANTE[d.metodo].toLowerCase();
  const origen = cuenta ? `desde ${cuenta.nombre}` : 'sin cuenta elegida';
  const saldo = t.saldoPendiente > 0
    ? `y queda un saldo de ${formatCurrency(t.saldoPendiente)} (vence ${fechaCorta(d.fechaVencimiento)})`
    : 'y no queda saldo';
  return `${destino}, se pagan ${formatCurrency(t.pagadoHoy)} por ${medio} ${origen} ${saldo}.`;
}

export const CONTRATO_COMPRA_INSTANTE: ContratoCampoInstante[] = [
  { campo: 'tipo', tipo: "'en_sitio' | 'en_ruta'", estado: 'existe', origenOQueFalta: 'PasoTipoCompra ya existe en /compras/directa (en_ruta abre pedido).' },
  { campo: 'proveedorId / regimen', tipo: "'general' | 'pequeno'", estado: 'existe', origenOQueFalta: 'suppliers.id y separaIva(proveedor) en lib/proveedores.ts.' },
  { campo: 'destinoId / fechaLlegada', tipo: 'string', estado: 'existe', origenOQueFalta: 'locations.id y purchase_orders.expected_date.' },
  { campo: 'modalidadPago', tipo: "'contado' | 'parcial' | 'credito'", estado: 'falta', origenOQueFalta: 'Hoy useCompra solo tiene credito boolean; no admite pago parcial en el mismo paso.' },
  { campo: 'cuentaId (caja abierta)', tipo: 'CuentaInstante', estado: 'existe', origenOQueFalta: 'money_accounts; falta validar estado de turno de caja antes de elegir Cajón.' },
  { campo: 'cuenta efectivo_calle', tipo: "'efectivo_calle'", estado: 'falta', origenOQueFalta: 'No existe cuenta o caja chica para efectivo que llevaba el colaborador fuera.' },
  { campo: 'metodo = tarjeta', tipo: "'tarjeta'", estado: 'falta', origenOQueFalta: 'pay_supplier y lib/pagos.ts solo aceptan efectivo, transferencia, deposito y cheque.' },
  { campo: 'montoPagado / saldoPendiente', tipo: 'number', estado: 'falta', origenOQueFalta: 'confirmarFactura + pagarProveedor pagan todo o nada; falta abono inicial parcial en un flujo.' },
  { campo: 'compraEnRutaPagadaAdelantado', tipo: 'RPC transacción', estado: 'falta', origenOQueFalta: 'No existe en la base registrar una compra en ruta (sin sumar stock) ya pagada o con anticipo.' },
];
