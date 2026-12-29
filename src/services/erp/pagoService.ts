/**
 * pagoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cuentas de dinero (Cajón, bancos) y pagos a proveedores.
 *
 * POR QUÉ EXISTE: Única capa que habla con money_accounts y
 *            register_payment (y create_money_account, register_money_movement). El pago nunca se escribe directo: la RPC
 *            lo reparte en la factura, revisa el límite del rol y deja la
 *            contabilidad en un solo paso.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts
 * USADO EN:   hooks/useCompra.ts, hooks/useFacturas.ts, hooks/useCuentasDinero.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import { MOVIMIENTOS_RECIENTES } from '@/lib/constants';
import type { CuentaConSaldo, CuentaDinero, Movimiento } from '@/types/facturas';
import type { Json } from '@/types/supabaseErp';

export async function listarCuentas(companyId: string): Promise<CuentaDinero[]> {
  const { data, error } = await supabaseErp.from('money_accounts').select('id, company_id, name, kind, archived')
    .eq('company_id', companyId).eq('archived', false).order('name');
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar la caja y los bancos.'), { cause: error });
  return (data ?? []).map((c) => ({ id: c.id, nombre: c.name, tipo: c.kind }));
}

// Las mismas, con lo que se puede sacar hoy: en una caja abierta, lo del turno (67_solicitar_fondos.sql). Si el rol no ve saldos, salen sin él y se puede pagar igual.
export async function listarCuentasParaPagar(companyId: string): Promise<CuentaDinero[]> {
  const [cuentas, saldos] = await Promise.all([
    listarCuentas(companyId), supabaseErp.rpc('money_account_available', { p_company: companyId }),
  ]);
  if (saldos.error) return cuentas;
  const saldo = new Map((saldos.data ?? []).map((s) => [s.money_account_id, Number(s.available)]));
  return cuentas.map((c) => ({ ...c, saldo: saldo.get(c.id) ?? 0 }));
}

// p_payload como lo arma lib/pagos.ts (aPayloadPago). Devuelve el id.
export async function registrarPago(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_payment', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible registrar el pago.'), { cause: error });
  return data;
}

// Todas las cuentas (también archivadas) con su saldo del libro, para la pantalla de cuentas.
export async function listarCuentasConSaldo(companyId: string): Promise<CuentaConSaldo[]> {
  const [cuentas, saldos] = await Promise.all([
    supabaseErp.from('money_accounts').select('id, company_id, name, kind, bank_name, account_number_last4, archived').eq('company_id', companyId),
    supabaseErp.rpc('money_account_balances', { p_company: companyId }),
  ]);
  const error = cuentas.error ?? saldos.error;
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar la caja y los bancos.'), { cause: error });
  const saldo = new Map((saldos.data ?? []).map((s) => [s.money_account_id, Number(s.balance)]));
  return (cuentas.data ?? []).map((c) => ({
    id: c.id, nombre: c.name, tipo: c.kind, banco: c.bank_name, ultimos4: c.account_number_last4,
    archivada: c.archived, saldo: saldo.get(c.id) ?? 0,
  }));
}

// p_payload como lo arma lib/cuentasDinero.ts (aPayloadCuenta). Devuelve el id.
export async function crearCuenta(companyId: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('create_money_account', { p_company: companyId, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible crear la cuenta.'), { cause: error });
  return data;
}

// p_payload como lo arma lib/movimientosDinero.ts (aPayloadMovimiento). Devuelve el id.
export async function registrarMovimiento(companyId: string, clave: string, payload: Json): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_money_movement', { p_company: companyId, p_key: clave, p_payload: payload });
  if (error) throw new Error(mensajeErp(error, 'No fue posible registrar el movimiento.'), { cause: error });
  return data;
}

// Los últimos movimientos con motivo, el más nuevo arriba, con el nombre de cada cuenta.
export async function listarMovimientos(companyId: string, cuentas: CuentaConSaldo[]): Promise<Movimiento[]> {
  const { data, error } = await supabaseErp.from('money_movements')
    .select('id, company_id, money_account_id, to_account_id, reason, direction, amount, note, movement_date, created_at')
    .eq('company_id', companyId).order('created_at', { ascending: false }).limit(MOVIMIENTOS_RECIENTES);
  if (error) throw new Error(mensajeErp(error, 'No fue posible cargar los movimientos.'), { cause: error });
  const nombre = new Map(cuentas.map((c) => [c.id, c.nombre]));
  return (data ?? []).map((m) => ({
    id: m.id, cuenta: nombre.get(m.money_account_id) ?? 'Cuenta', destino: m.to_account_id ? nombre.get(m.to_account_id) ?? 'Cuenta' : null,
    motivo: m.reason, entra: m.direction === 'entra', monto: Number(m.amount), nota: m.note, fecha: m.movement_date,
  }));
}

export async function archivarCuenta(companyId: string, id: string, archivar: boolean): Promise<void> {
  const { error } = await supabaseErp.from('money_accounts').update({ archived: archivar }).eq('id', id).eq('company_id', companyId);
  if (error) throw new Error(mensajeErp(error, 'No fue posible archivar la cuenta.'), { cause: error });
}
