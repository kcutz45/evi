/**
 * pagos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del pago a un proveedor: de qué cuenta sale, con qué
 *            método (según la cuenta), qué falta y el pedido para
 *            pay_supplier (39_cuentas_por_pagar.sql).
 *
 * POR QUÉ EXISTE: De contado se paga al registrar la compra; al crédito,
 *            después desde Facturas, completo o en abonos. Del Cajón solo
 *            sale efectivo; de un banco, transferencia, depósito o cheque:
 *            así la caja cuadra.
 *
 * DEPENDE DE: lib/formatCurrency.ts
 * USADO EN:   hooks/useCompra.ts, hooks/useFacturas.ts,
 *             components/erp/compras/CamposPago.tsx
 * ---------------------------------------------------------------
 */
import { formatCurrency } from '@/lib/formatCurrency';
import type { CuentaDinero, DatosPago, MetodoPago } from '@/types/facturas';
import type { NuevoPagoProveedor } from '@/types/porPagar';

export const TEXTO_METODO: Record<MetodoPago, string> = {
  efectivo: 'Efectivo', transferencia: 'Transferencia', deposito: 'Depósito', cheque: 'Cheque',
};

export const metodosDe = (c: CuentaDinero | undefined): MetodoPago[] =>
  !c || c.tipo === 'efectivo' ? ['efectivo'] : ['transferencia', 'deposito', 'cheque'];

// El Cajón primero: casi siempre se paga en efectivo al que trae el camión.
export function pagoInicial(cuentas: CuentaDinero[]): DatosPago {
  const cuenta = cuentas.find((c) => c.tipo === 'efectivo') ?? cuentas[0];
  return { cuentaId: cuenta?.id ?? '', metodo: metodosDe(cuenta)[0] ?? 'efectivo', referencia: '' };
}

// Al cambiar de cuenta, el método tiene que ser uno de los suyos.
export function cambiarCuenta(p: DatosPago, cuentas: CuentaDinero[], cuentaId: string): DatosPago {
  const metodos = metodosDe(cuentas.find((c) => c.id === cuentaId));
  return { ...p, cuentaId, metodo: metodos.includes(p.metodo) ? p.metodo : metodos[0] ?? 'efectivo' };
}

export function faltaEnPago(p: DatosPago, monto: number | null, saldo: number): string | null {
  if (!p.cuentaId) return 'Seleccione de dónde sale el dinero.';
  if (!monto) return 'Ingrese cuánto paga (solo números).';
  if (monto > saldo) return `No puede pagar más de lo que se debe (${formatCurrency(saldo)}).`;
  if (p.metodo !== 'efectivo' && !p.referencia.trim()) return 'Ingrese el número de la boleta o del cheque.';
  return null;
}

// Pago de una sola factura (de contado o desde Facturas). pay_supplier liga el
// efectivo al turno abierto de la caja y pide permiso si pasa el límite.
export function aPagoFactura(proveedorId: string, facturaId: string, monto: number, p: DatosPago): NuevoPagoProveedor {
  return {
    proveedorId, monto, metodo: p.metodo, cuentaId: p.cuentaId, referencia: p.referencia.trim() || null,
    reparto: [{ documentoId: facturaId, monto }],
  };
}
