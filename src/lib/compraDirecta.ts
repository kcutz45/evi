/**
 * compraDirecta.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras del paso «Documento y pago» de Nueva compra:
 *            el comprobante, si se pagó todo, una parte o quedó a
 *            crédito, qué le falta y la frase de lo que va a pasar.
 *
 * POR QUÉ EXISTE: Pedido del dueño (17-dic-2026, §20 y §21 de
 *            ERP_CAMBIOS_SESION.md): quien compra fuera del local anota
 *            mercadería, comprobante y pago en un solo flujo. Reusa las
 *            reglas de lib/facturas.ts y lib/pagos.ts para no duplicar.
 *
 * DEPENDE DE: lib/facturas.ts, lib/pagos.ts, lib/formatCurrency.ts
 * USADO EN:   hooks/useCompraDirecta.ts,
 *             components/erp/compras/compraInstante/*
 * ---------------------------------------------------------------
 */
import { CENTAVOS } from '@/lib/constants';
import { hoyGT } from '@/lib/dates';
import { faltaEnCompra, montosCompra, plazoInicial, type MontosCompra } from '@/lib/facturas';
import { AVISO_COMA, comaMalPuesta, formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { faltaEnPago, TEXTO_METODO } from '@/lib/pagos';
import type { Proveedor } from '@/types/compras';
import type { CuentaDinero, DatosCompra, DatosPago, TipoDocumento } from '@/types/facturas';

export type ModalidadPago = 'contado' | 'parcial' | 'credito';

export interface DocumentoPago {
  tipo: TipoDocumento;
  serie: string;
  numero: string;
  fecha: string;
  modalidad: ModalidadPago;
  // Lo que se pagó hoy cuando fue una parte.
  abono: string;
  // Cuándo vence lo que queda por pagar (parcial o crédito).
  vence: string;
}

export const OPCIONES_MODALIDAD: { valor: ModalidadPago; titulo: string; ayuda: string }[] = [
  { valor: 'contado', titulo: 'Pagado completamente', ayuda: 'No queda saldo pendiente.' },
  { valor: 'parcial', titulo: 'Pago parcial', ayuda: 'Paga una parte hoy.' },
  { valor: 'credito', titulo: 'Crédito', ayuda: 'Se paga después.' },
];

// Lo de siempre con ese proveedor: su documento y, si da días, a crédito.
// acordado: la fecha que se fijó al hacer el pedido (undefined: no se acordó nada).
export function documentoInicial(p: Proveedor | undefined, acordado?: string | null): DocumentoPago {
  const hoy = hoyGT();
  const dias = p?.diasCredito ?? 0;
  const { credito, vence } = plazoInicial(hoy, dias, acordado);
  return {
    tipo: p?.documento === 'sin_factura' ? 'recibo' : 'factura', serie: '', numero: '', fecha: hoy,
    modalidad: credito ? 'credito' : 'contado', abono: '', vence,
  };
}

// Como DatosCompra de lib/facturas.ts: lo que no se paga hoy queda con vencimiento.
export const comoDatosCompra = (d: DocumentoPago, total: string): DatosCompra => ({
  tipo: d.tipo, serie: d.serie, numero: d.numero, fecha: d.fecha, total, descuento: '',
  credito: d.modalidad !== 'contado', vence: d.vence, venceAuto: false,
});

export const montosDirecta = (d: DocumentoPago, total: string, separa: boolean): MontosCompra =>
  montosCompra(comoDatosCompra(d, total), separa);

// Cuánto sale hoy de la cuenta.
export function pagoDeHoy(d: DocumentoPago, total: number): number {
  if (d.modalidad === 'contado') return total;
  if (d.modalidad === 'credito') return 0;
  return leerMonto(d.abono) ?? 0;
}

// La base deja pagar más de lo que hay: se avisa para que la cuenta no quede en negativo sin saberlo.
export function avisoSaldo(cuenta: CuentaDinero | undefined, pago: number): string | null {
  if (cuenta?.saldo === undefined || pago <= 0 || pago <= cuenta.saldo) return null;
  return `Saldo insuficiente en ${cuenta.nombre}: ${formatCurrency(cuenta.saldo)}. Registre un ingreso, elija otra cuenta o seleccione «Crédito». Si continúa, la cuenta quedará en ${formatCurrency(cuenta.saldo - pago)}.`;
}

function faltaEnAbono(d: DocumentoPago, total: number): string | null {
  if (comaMalPuesta(d.abono)) return AVISO_COMA;
  const abono = leerMonto(d.abono);
  if (!abono) return 'Ingrese el pago de hoy (solo números, ej. 1000.00).';
  if (abono >= total) return `Si pagó ${formatCurrency(total)} o más, seleccione «Pagado completamente».`;
  return null;
}

// Qué le falta al paso; null = listo.
export function faltaEnDocumentoPago(d: DocumentoPago, total: string, pago: DatosPago): string | null {
  const enCompra = faltaEnCompra(comoDatosCompra(d, total));
  if (enCompra) return enCompra;
  const monto = leerMonto(total) ?? 0;
  if (d.modalidad === 'credito') return null;
  if (d.modalidad === 'parcial') {
    const enAbono = faltaEnAbono(d, monto);
    if (enAbono) return enAbono;
  }
  return faltaEnPago(pago, pagoDeHoy(d, monto), monto);
}

const fecha = (iso: string) => iso.split('-').reverse().join('/');
const comoPaga = (p: DatosPago) => (p.metodo === 'efectivo' ? 'en efectivo' : `por ${TEXTO_METODO[p.metodo].toLowerCase()}`);

// «Entra al inventario de Tienda, se pagan Q2,700.00 por transferencia desde Banco Industrial y no queda saldo.»
export function fraseCompraDirecta(ubicacion: string, d: DocumentoPago, total: number, pago: DatosPago, cuentas: CuentaDinero[]): string {
  const entra = `Se registra en el inventario de ${ubicacion || 'la ubicación elegida'}`;
  if (d.modalidad === 'credito') return `${entra}, no se paga ahora y quedan ${formatCurrency(total)} por pagar (vence el ${fecha(d.vence)}).`;
  const hoy = pagoDeHoy(d, total);
  const cuenta = cuentas.find((c) => c.id === pago.cuentaId)?.nombre ?? 'la cuenta elegida';
  const saldo = Math.round((total - hoy) * CENTAVOS) / CENTAVOS;
  const resto = saldo > 0 ? `y quedan ${formatCurrency(saldo)} por pagar (vence el ${fecha(d.vence)})` : 'y no queda saldo';
  return `${entra}, se pagan ${formatCurrency(hoy)} ${comoPaga(pago)} desde ${cuenta} ${resto}.`;
}
