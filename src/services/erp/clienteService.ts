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

function mapear(fila: { id: string; nit: string; name: string; phone: string | null; price_list_id: string | null }, listas: Map<string, string>): ClienteVenta {
  return { id: fila.id, nit: fila.nit, nombre: fila.name, telefono: fila.phone, listaPrecioId: fila.price_list_id,
    listaPrecio: fila.price_list_id ? listas.get(fila.price_list_id) ?? null : null };
}

async function nombresDeListas(companyId: string, ids: (string | null)[]): Promise<Map<string, string>> {
  const usadas = [...new Set(ids.filter((x): x is string => x !== null))];
  if (usadas.length === 0) return new Map();
  const { data, error } = await supabaseErp.from('price_lists').select('id, name').eq('company_id', companyId).in('id', usadas);
  if (error) throw new Error(mensajeErp(error, 'No fue posible leer el tipo de precio.'), { cause: error });
  return new Map(data.map((l) => [l.id, l.name]));
}

// La lista de precios de un cliente (null = Público), para su ficha.
export async function listaDeCliente(companyId: string, clienteId: string): Promise<string | null> {
  const { data, error } = await supabaseErp.from('customers').select('id, price_list_id')
    .eq('company_id', companyId).eq('id', clienteId).maybeSingle();
  if (error) throw new Error(mensajeErp(error, 'No fue posible leer el tipo de precio.'), { cause: error });
  return data?.price_list_id ?? null;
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
  const filas = data ?? [];
  const listas = await nombresDeListas(companyId, filas.map((f) => f.price_list_id));
  return filas.map((f) => mapear(f, listas));
}

// Alta rápida desde caja, con o sin NIT (save_customer, 38: clientes.editar
// o Dueño; NIT repetido → NIT_REPETIDO).
export async function crearClienteRapido(companyId: string, datos: ClienteRapidoValido): Promise<ClienteVenta> {
  const nit = datos.nit === 'CF' ? '' : datos.nit;
  const { data, error } = await supabaseErp.rpc('save_customer', {
    p_company: companyId, p_customer: null,
    p_payload: { nombre: datos.nombre, nit, telefono: datos.telefono, direccion: '', ...(datos.listaPrecio ? { lista_precio: datos.listaPrecio } : {}) },
  });
  if (error) throw new Error(mensajeErp(error, 'No fue posible guardar el cliente.'), { cause: error });
  const lista = datos.listaPrecio || null;
  const nombres = await nombresDeListas(companyId, [lista]).catch(() => new Map<string, string>());
  return { id: data, nit: datos.nit, nombre: datos.nombre, telefono: datos.telefono || null, listaPrecioId: lista, listaPrecio: lista ? nombres.get(lista) ?? null : null };
}
