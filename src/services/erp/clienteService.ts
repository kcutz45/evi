/**
 * clienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscar clientes por NIT o nombre y registrar un cliente
 *            rápido (con o sin NIT) desde el punto de venta (/vender, F8).
 *
 * POR QUÉ EXISTE: Única capa que habla con public.customers en Supabase.
 *            Las pantallas y hooks nunca consultan la tabla directo.
 *
 * DEPENDE DE: lib/supabaseErp.ts, lib/erpErrores.ts, lib/clientesVenta.ts,
 *             types/ventas.ts
 * USADO EN:   components/erp/vender/HojaClienteVenta.tsx (vía hook)
 * ---------------------------------------------------------------
 */
import type { ClienteRapidoValido } from '@/lib/clientesVenta';
import { mensajeErp } from '@/lib/erpErrores';
import { supabaseErp } from '@/lib/supabaseErp';
import type { ClienteVenta } from '@/types/ventas';

const COLUMNAS = 'id, nit, name, phone, price_list_id';

function mapear(fila: { id: string; nit: string; name: string; phone: string | null; price_list_id: string | null }): ClienteVenta {
  return { id: fila.id, nit: fila.nit, nombre: fila.name, telefono: fila.phone, listaPrecioId: fila.price_list_id };
}

// Busca clientes activos por NIT o nombre (máximo 15). Sin texto devuelve los más recientes.
export async function buscarClientesVenta(companyId: string, consulta: string): Promise<ClienteVenta[]> {
  const q = consulta.trim().replace(/[%_,()]/g, '');
  let req = supabaseErp.from('customers').select(COLUMNAS)
    .eq('company_id', companyId).eq('archived', false);
  if (q) {
    const nitLimpio = q.toUpperCase().replace(/[\s/-]/g, '');
    req = req.or(`name.ilike.%${q}%,nit.ilike.%${nitLimpio}%`);
  }
  const { data, error } = await req.order('name').limit(15);
  if (error) throw new Error(mensajeErp(error, 'No fue posible buscar clientes.'), { cause: error });
  return (data ?? []).map(mapear);
}

// Alta rápida desde caja, con o sin NIT (save_customer, 38: clientes.editar
// o Dueño; NIT repetido → NIT_REPETIDO).
export async function crearClienteRapido(companyId: string, datos: ClienteRapidoValido): Promise<ClienteVenta> {
  const nit = datos.nit === 'CF' ? '' : datos.nit;
  const { data, error } = await supabaseErp.rpc('save_customer', {
    p_company: companyId, p_customer: null,
    p_payload: { nombre: datos.nombre, nit, telefono: datos.telefono, direccion: '' },
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el cliente.'), { cause: error });
  return { id: data, nit: datos.nit, nombre: datos.nombre, telefono: datos.telefono || null, listaPrecioId: null };
}
