/**
 * fiadoService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Hablar con la base para el módulo Clientes: la lista con lo
 *            que debe cada uno, su estado de cuenta, crear o completar un
 *            cliente, ponerle límite de fiado y registrar un abono.
 *
 * POR QUÉ EXISTE: Única capa que llama a las RPC de 38_fiado_clientes.sql.
 *            Las reglas (quién puede, a qué deuda va el abono) viven en la
 *            base; aquí solo se envía y se valida lo que vuelve.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/fiadoEsquemas.ts,
 *             types/clientes.ts
 * USADO EN:   hooks/useClientes.ts, hooks/useCuentaCliente.ts
 * ---------------------------------------------------------------
 */
import { mensajeErp } from '@/lib/erpErrores';
import { cuentasSchema, estadoCuentaSchema } from '@/lib/fiadoEsquemas';
import { supabaseErp } from '@/lib/supabaseErp';
import type { CreditoCliente, CuentaCliente, EstadoCuenta, FormaCliente, NuevoAbono } from '@/types/clientes';

function falla(error: unknown, texto: string): never {
  throw new Error(mensajeErp(error, texto), { cause: error });
}

const INCOMPLETO = 'Los datos llegaron incompletos. Vuelva a cargar.';

export async function listarCuentas(companyId: string, consulta: string): Promise<CuentaCliente[]> {
  const q = consulta.trim();
  const { data, error } = await supabaseErp.rpc('customer_accounts', { p_company: companyId, ...(q ? { p_query: q } : {}) });
  if (error) falla(error, 'No fue posible cargar los clientes.');
  const r = cuentasSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

export async function estadoDeCuenta(companyId: string, clienteId: string): Promise<EstadoCuenta> {
  const { data, error } = await supabaseErp.rpc('customer_statement', { p_company: companyId, p_customer: clienteId });
  if (error) falla(error, 'No fue posible cargar la cuenta del cliente.');
  const r = estadoCuentaSchema.safeParse(data);
  if (!r.success) throw new Error(INCOMPLETO, { cause: r.error });
  return r.data;
}

// clienteId null = cliente nuevo. Devuelve el id del cliente.
export async function guardarCliente(companyId: string, clienteId: string | null, f: FormaCliente): Promise<string> {
  const { data, error } = await supabaseErp.rpc('save_customer', {
    p_company: companyId, p_customer: clienteId,
    p_payload: { nombre: f.nombre, nit: f.nit, telefono: f.telefono, direccion: f.direccion,
      ...(f.listaPrecio === undefined ? {} : { lista_precio: f.listaPrecio }) },
  });
  if (error) falla(error, 'No fue posible guardar el cliente.');
  return data;
}

export async function ponerCredito(companyId: string, clienteId: string, c: CreditoCliente): Promise<void> {
  const { error } = await supabaseErp.rpc('set_customer_credit', {
    p_company: companyId, p_customer: clienteId, p_limit: c.limite, p_days: c.dias, p_blocked: c.bloqueado,
  });
  if (error) falla(error, 'No fue posible cambiar el crédito.');
}

// clave: la misma en cada reintento del mismo abono (no se cobra dos veces).
export async function registrarAbono(companyId: string, clave: string, a: NuevoAbono): Promise<string> {
  const { data, error } = await supabaseErp.rpc('register_customer_payment', {
    p_company: companyId, p_key: clave,
    p_payload: {
      customer_id: a.clienteId, amount: a.monto.toFixed(2), method: a.forma,
      ...(a.cuentaId ? { money_account_id: a.cuentaId } : {}),
      ...(a.referencia ? { reference: a.referencia } : {}),
    },
  });
  if (error) falla(error, 'No fue posible guardar el abono.');
  return data;
}
