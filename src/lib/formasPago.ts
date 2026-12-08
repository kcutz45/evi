/**
 * formasPago.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cómo se llama cada forma de pago en pantalla y en qué
 *            orden se muestran.
 *
 * POR QUÉ EXISTE: La base guarda 'efectivo', 'tarjeta'…; la caja, el
 *            cobro y el ticket las nombran igual.
 *
 * DEPENDE DE: types/ventas.ts
 * USADO EN:   components/erp/caja/turno/*
 * ---------------------------------------------------------------
 */
import type { FormaPago } from '@/types/ventas';

export const FORMAS_PAGO: FormaPago[] = ['efectivo', 'tarjeta', 'transferencia', 'deposito', 'cheque'];

const NOMBRES: Record<FormaPago, string> = {
  efectivo: 'Efectivo', tarjeta: 'Tarjeta', transferencia: 'Transferencia', deposito: 'Depósito', cheque: 'Cheque',
};

// Una forma que la base mande y la app no conozca se muestra tal cual.
export function nombreFormaPago(forma: string): string {
  return forma in NOMBRES ? NOMBRES[forma as FormaPago] : forma;
}
