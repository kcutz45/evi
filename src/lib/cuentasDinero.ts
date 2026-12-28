/**
 * cuentasDinero.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Reglas puras de las cuentas de dinero: quién las edita,
 *            validar la hoja de cuenta nueva y armar el payload de
 *            create_money_account.
 *
 * POR QUÉ EXISTE: La pantalla y el hook no repiten validaciones; aquí se
 *            prueban sin React.
 *
 * DEPENDE DE: lib/constants.ts, lib/formatCurrency.ts, types/facturas.ts
 * USADO EN:   hooks/useCuentasDinero.ts, components/erp/caja/*
 * ---------------------------------------------------------------
 */
import { EDITAN_CUENTAS } from '@/lib/constants';
import { AVISO_COMA, comaMalPuesta, leerMonto } from '@/lib/formatCurrency';
import type { CuentaConSaldo, DatosCuenta, TipoCuentaNueva } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';

export const editaCuentas = (esDueno: boolean, roles: string[]) => esDueno || roles.some((r) => EDITAN_CUENTAS.includes(r));

export const CUENTA_VACIA: DatosCuenta = { tipo: 'banco', nombre: '', banco: '', ultimos4: '', saldoInicial: '' };

export const TEXTO_TIPO_CUENTA: Record<TipoCuentaNueva, { nombre: string; ayuda: string }> = {
  banco: { nombre: 'Cuenta de banco', ayuda: 'Para pagar por transferencia, depósito o cheque.' },
  efectivo: { nombre: 'Efectivo aparte', ayuda: 'Caja chica o dinero guardado fuera del cajón.' },
};

// Caja y Bancos van en pantallas separadas (dueño, 28-dic-2026).
export type ClaseCuenta = 'caja' | 'bancos';
export const claseDe = (c: { tipo: string }): ClaseCuenta => (c.tipo === 'efectivo' ? 'caja' : 'bancos');
export const TEXTO_CLASE: Record<ClaseCuenta, { titulo: string; detalle: string; total: string; agregar: string; vacio: string; nueva: TipoCuentaNueva }> = {
  caja: { titulo: 'Efectivo', detalle: 'El cajón y lo que guarda aparte.', total: 'Total en efectivo', agregar: 'Agregar', vacio: 'Todavía no hay efectivo registrado.', nueva: 'efectivo' },
  bancos: { titulo: 'Bancos', detalle: 'Sus cuentas y sus movimientos.', total: 'Total en bancos', agregar: 'Agregar cuenta', vacio: 'Agregue una cuenta para cobrar o pagar con transferencia y tarjeta.', nueva: 'banco' },
};

export type ErroresCuenta = Partial<Record<'nombre' | 'ultimos4' | 'saldoInicial', string>>;

// Si el nombre queda vacío se arma con el banco: "Banrural ··1234".
export function nombreSugerido(d: DatosCuenta): string {
  if (d.nombre.trim()) return d.nombre.trim();
  if (d.tipo !== 'banco' || !d.banco.trim()) return '';
  return d.ultimos4.trim() ? `${d.banco.trim()} ··${d.ultimos4.trim()}` : d.banco.trim();
}

export function erroresCuenta(d: DatosCuenta): ErroresCuenta {
  const e: ErroresCuenta = {};
  if (!nombreSugerido(d)) e.nombre = d.tipo === 'banco' ? 'Ingrese el banco o un nombre.' : 'Ingrese un nombre.';
  if (d.tipo === 'banco' && d.ultimos4.trim() && !/^\d{4}$/.test(d.ultimos4.trim())) e.ultimos4 = 'Son los últimos 4 números.';
  if (comaMalPuesta(d.saldoInicial)) e.saldoInicial = AVISO_COMA;
  else if (d.saldoInicial.trim() && leerMonto(d.saldoInicial) === null) e.saldoInicial = 'Ingrese un monto, por ejemplo 1500.00';
  return e;
}

export function aPayloadCuenta(d: DatosCuenta): Json {
  const banco = d.tipo === 'banco';
  return {
    name: nombreSugerido(d),
    kind: d.tipo,
    bank_name: banco ? d.banco.trim() || null : null,
    last4: banco ? d.ultimos4.trim() || null : null,
    opening_balance: leerMonto(d.saldoInicial) ?? 0,
  };
}

// Primero el Cajón y el efectivo, después los bancos; las archivadas al final.
export function ordenarCuentas(cuentas: CuentaConSaldo[]): CuentaConSaldo[] {
  const peso = (c: CuentaConSaldo) => (c.archivada ? 2 : 0) + (c.tipo === 'efectivo' ? 0 : 1);
  return [...cuentas].sort((a, b) => peso(a) - peso(b) || a.nombre.localeCompare(b.nombre));
}
