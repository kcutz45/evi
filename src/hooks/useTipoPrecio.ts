/**
 * useTipoPrecio.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Qué tipo de precio (Público, Mayorista…) tiene un cliente y
 *            cuáles se le pueden asignar. También crea uno nuevo.
 *
 * POR QUÉ EXISTE: Las listas de precios existían, pero ninguna pantalla
 *            las asignaba a un cliente (27-dic-2026).
 *
 * DEPENDE DE: hooks/useAsyncData.ts, services/erp/precioService.ts, services/erp/clienteService.ts
 * USADO EN:   app/(erp)/clientes/page.tsx, app/(erp)/clientes/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { OpcionSelect } from '@/components/ui/CampoSelect';
import { listaDeCliente } from '@/services/erp/clienteService';
import { guardarLista, listarListas } from '@/services/erp/precioService';
import type { ListaPrecios } from '@/types/precios';
import { useAsyncData } from './useAsyncData';

export interface TipoPrecio {
  // '' = Público (la lista principal).
  valor: string;
  nombre: string;
  // null = todavía carga, falló o su rol no lo cambia: el campo no se muestra.
  opciones: OpcionSelect[] | null;
  crear: (nombre: string) => Promise<TipoCreado>;
}

export type TipoCreado = { ok: true; id: string } | { ok: false; error: string };

interface Datos { listas: ListaPrecios[]; actual: string | null }
const VACIO: Datos = { listas: [], actual: null };

// clienteId null = cliente nuevo.
export function useTipoPrecio(companyId: string, clienteId: string | null, puedeEditar: boolean): TipoPrecio & { recargar: () => void } {
  const { data, isLoading, error, recargar, establecer } = useAsyncData<Datos>(async () => {
    const [listas, actual] = await Promise.all([listarListas(companyId), clienteId ? listaDeCliente(companyId, clienteId) : null]);
    return { listas, actual };
  }, VACIO, `${companyId}|${clienteId ?? ''}`);
  const principal = data.listas.find((l) => l.principal);
  const valor = data.actual === null || data.actual === principal?.id ? '' : data.actual;
  const opciones = data.listas.filter((l) => l.principal || !l.archivada || l.id === valor)
    .map((l) => ({ valor: l.principal ? '' : l.id, texto: l.nombre }));
  // Se agrega sin recargar: la hoja abierta no pierde lo ya escrito.
  const crear = async (texto: string): Promise<TipoCreado> => {
    const nombre = texto.trim();
    if (!nombre) return { ok: false, error: 'Escriba el nombre.' };
    if (data.listas.some((l) => l.nombre.toLowerCase() === nombre.toLowerCase())) return { ok: false, error: 'Ya existe un tipo de precio con ese nombre.' };
    try {
      const id = await guardarLista(companyId, { nombre });
      establecer((d) => ({ ...d, listas: [...d.listas, { id, nombre, principal: false, archivada: false }] }));
      return { ok: true, id };
    } catch (err) {
      return { ok: false, error: err instanceof Error ? err.message : 'No fue posible crear el tipo de precio.' };
    }
  };
  const lista = !isLoading && !error && opciones.length > 0;
  return {
    valor, recargar, crear, opciones: lista && puedeEditar ? opciones : null,
    nombre: lista ? opciones.find((o) => o.valor === valor)?.texto ?? 'Público' : '…',
  };
}
