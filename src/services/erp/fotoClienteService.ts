/**
 * fotoClienteService.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Leer, guardar y quitar la foto de los clientes en el almacén
 *            privado «fotos-clientes».
 *
 * POR QUÉ EXISTE: La foto es dato personal: se muestra con direcciones que
 *            vencen, nunca públicas. Quién puede verla lo decide la base
 *            (56_foto_cliente.sql).
 *
 * DEPENDE DE: lib/supabaseErp.ts
 * USADO EN:   hooks/useFotosClientes.ts
 * ---------------------------------------------------------------
 */
import { supabaseErp } from '@/lib/supabaseErp';

const ALMACEN = 'fotos-clientes';
const VIGENCIA_SEGUNDOS = 3600;

const ruta = (companyId: string, clienteId: string) => `${companyId}/${clienteId}.jpg`;

// Dirección temporal de cada cliente que tenga foto. Los demás no aparecen.
export async function fotosDeClientes(companyId: string, ids: string[]): Promise<Record<string, string>> {
  if (ids.length === 0) return {};
  const { data, error } = await supabaseErp.storage.from(ALMACEN).createSignedUrls(ids.map((id) => ruta(companyId, id)), VIGENCIA_SEGUNDOS);
  if (error) throw new Error('No fue posible cargar las fotos.', { cause: error });
  const porRuta = new Map(data.filter((x) => !x.error && x.signedUrl).map((x) => [x.path, x.signedUrl]));
  return Object.fromEntries(ids.flatMap((id) => {
    const url = porRuta.get(ruta(companyId, id));
    return url ? [[id, url]] : [];
  }));
}

export async function guardarFoto(companyId: string, clienteId: string, foto: Blob): Promise<void> {
  const { error } = await supabaseErp.storage.from(ALMACEN)
    .upload(ruta(companyId, clienteId), foto, { upsert: true, contentType: 'image/jpeg', cacheControl: '0' });
  if (error) throw new Error('No fue posible guardar la foto.', { cause: error });
}

export async function quitarFoto(companyId: string, clienteId: string): Promise<void> {
  const { data, error } = await supabaseErp.storage.from(ALMACEN).remove([ruta(companyId, clienteId)]);
  // Sin permiso, Storage no falla: responde que no quitó nada.
  if (error || data.length === 0) throw new Error('No fue posible quitar la foto.', { cause: error });
}
