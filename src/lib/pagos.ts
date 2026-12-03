/**
 * pagos.ts (lib)
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas del pago a un proveedor: de qué cuenta sale, con qué
 *            método (según la cuenta), qué falta y el payload de
 *            register_payment.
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
import type { Json } from '@/types/supabaseErp';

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
  if (!p.cuentaId) return 'Elegí de dónde sale el dinero.';
  if (!monto) return 'Escribí cuánto pagás (solo números).';
  if (monto > saldo) return `No podés pagar más de lo que se debe (${formatCurrency(saldo)}).`;
  return null;
}

// p_payload como lo espera register_payment (11_rpc_compras_inventario.sql).
export function aPayloadPago(proveedorId: string, facturaId: string, monto: number, p: DatosPago): Json {
  return {
    direction: 'saliente', supplier_id: proveedorId, money_account_id: p.cuentaId, method: p.metodo,
    reference: p.referencia.trim() || null, amount: monto, allocations: [{ document_id: facturaId, amount: monto }],
  };
}
