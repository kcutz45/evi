/**
 * porPagar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas puras de cuentas por pagar: los totales de la
 *            cabecera, si una factura está vencida y cómo se reparte un
 *            pago de la factura que vence antes a la que vence después.
 *
 * POR QUÉ EXISTE: La base reparte igual (app.supplier_payment_plan); la
 *            pantalla lo calcula antes para mostrar qué facturas quedan
 *            pagadas y dejar cambiarlo. Todo en centavos.
 *
 * DEPENDE DE: lib/constants.ts, types/porPagar.ts
 * USADO EN:   hooks/usePorPagar.ts, hooks/usePagarProveedor.ts,
 *             components/erp/compras/porPagar/*
 * ---------------------------------------------------------------
 */
import { CENTAVOS, DIAS_POR_SEMANA } from './constants';
import { enDiasGT } from './dates';
import type { CreditoActivo, DeudaProveedor, DocumentoPorPagar } from '@/types/porPagar';

/** Lo que se muestra cuando la base dice SIN_PERMISO (ni Dueño ni «Pagar a proveedor»). */
export const SIN_PERMISO_POR_PAGAR =
  'Para ver los saldos con proveedores necesita el permiso «Pagar a proveedor». Solicítelo al Dueño.';

/** Cuando el turno de caja se cierra mientras se paga en efectivo (CAJA_CERRADA en pay_supplier). */
export const TURNO_CERRADO_AL_PAGAR = 'El turno de caja se cerró mientras se pagaba: abra otro o pague desde un banco.';

/** El primer intento sí se guardó y ahora se envía con otros datos (CLAVE_REUTILIZADA en pay_supplier). */
export const PAGO_YA_REGISTRADO = 'Este pago ya se registró con otra cuenta, forma de pago o referencia. Revíselo en Proveedores.';

/** El permiso del Dueño ya no sirve para este pago. */
export const PERMISO_YA_NO_SIRVE = 'La autorización no es válida (fue rechazada o el pago cambió). Solicite uno nuevo.';

const DECIMALES_MONTO = 2;
/** Monto como lo lee la base: texto con 2 decimales («1250.00»). */
export const montoTexto = (q: number): string => q.toFixed(DECIMALES_MONTO);

const aCentavos = (q: number): number => Math.round(q * CENTAVOS);
const aQuetzales = (c: number): number => c / CENTAVOS;
const sumar = (montos: number[]): number => aQuetzales(montos.reduce((s, m) => s + aCentavos(m), 0));

export interface TotalesPorPagar {
  debe: number;
  vencido: number;
  venceEstaSemana: number;
  proveedores: number;
}

export function totalesPorPagar(deudas: DeudaProveedor[]): TotalesPorPagar {
  return {
    debe: sumar(deudas.map((d) => d.debe)),
    vencido: sumar(deudas.map((d) => d.vencido)),
    venceEstaSemana: sumar(deudas.map((d) => d.venceEnSieteDias)),
    proveedores: deudas.length,
  };
}

/** hoy en formato YYYY-MM-DD (hora de Guatemala), como lo compara la base. */
export const estaVencido = (vence: string | null, hoy: string): boolean => vence !== null && vence < hoy;

export const totalPendiente = (docs: DocumentoPorPagar[]): number => sumar(docs.map((d) => d.pendiente));

export const totalVencido = (docs: DocumentoPorPagar[], hoy: string): number =>
  sumar(docs.filter((d) => estaVencido(d.vence, hoy)).map((d) => d.pendiente));

export interface LineaReparto {
  documentoId: string;
  monto: number;
  /** true si con este monto la factura queda pagada completa. */
  completa: boolean;
}

/** Reparte `monto` en el orden que vienen (la base los manda del que vence antes al que vence después). */
export function repartirPago(docs: DocumentoPorPagar[], monto: number): LineaReparto[] {
  let queda = aCentavos(monto);
  const lineas: LineaReparto[] = [];
  for (const d of docs) {
    if (queda <= 0) break;
    const pendiente = aCentavos(d.pendiente);
    const toma = Math.min(queda, pendiente);
    lineas.push({ documentoId: d.id, monto: aQuetzales(toma), completa: toma === pendiente });
    queda -= toma;
  }
  return lineas;
}

export const sumaReparto = (lineas: { monto: number }[]): number => sumar(lineas.map((l) => l.monto));

export interface GrupoCreditos {
  clave: 'vencidos' | 'semana' | 'despues';
  titulo: string;
  creditos: CreditoActivo[];
  total: number;
}

/** Los créditos en el orden en que hay que pagarlos; un grupo vacío no sale. */
export function creditosPorVencer(creditos: CreditoActivo[], hoy: string, limite: string = enDiasGT(DIAS_POR_SEMANA)): GrupoCreditos[] {
  const orden = [...creditos].sort((a, b) => a.vence.localeCompare(b.vence));
  const grupos: Omit<GrupoCreditos, 'total'>[] = [
    { clave: 'vencidos', titulo: 'Vencidos', creditos: orden.filter((c) => c.vence < hoy) },
    { clave: 'semana', titulo: 'Vencen esta semana', creditos: orden.filter((c) => c.vence >= hoy && c.vence <= limite) },
    { clave: 'despues', titulo: 'Vencen después', creditos: orden.filter((c) => c.vence > limite) },
  ];
  return grupos.filter((g) => g.creditos.length > 0).map((g) => ({ ...g, total: sumar(g.creditos.map((c) => c.pendiente)) }));
}
