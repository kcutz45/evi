/**
 * clienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscar clientes por NIT o nombre y registrar un cliente
 *            rápido desde el punto de venta (/vender, F8).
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
  if (error) throw new Error(mensajeErp(error, 'No pudimos buscar clientes.'), { cause: error });
  return (data ?? []).map(mapear);
}

// Alta rápida desde caja: requiere permiso clientes.editar (RLS).
export async function crearClienteRapido(companyId: string, datos: ClienteRapidoValido): Promise<ClienteVenta> {
  const { data, error } = await supabaseErp.from('customers')
    .insert({
      company_id: companyId,
      nit: datos.nit,
      name: datos.nombre,
      phone: datos.telefono || null,
    })
    .select(COLUMNAS)
    .single();
  if (error) {
    const dup = 'code' in error && error.code === '23505';
    throw new Error(dup ? `Ya existe un cliente con el NIT ${datos.nit}. Buscalo arriba.` : mensajeErp(error, 'No pudimos guardar el cliente.'), { cause: error });
  }
  return mapear(data);
}
