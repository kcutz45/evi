/**
 * useFichaProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La ficha de un producto (presentaciones, códigos y todos
 *            sus precios vigentes) y guardar las escalas de una
 *            presentación en una lista.
 *
 * POR QUÉ EXISTE: La pantalla de la ficha solo pinta. Después de
 *            guardar se recarga para mostrar lo que quedó en el servidor.
 *
 * DEPENDE DE: services/erp/precioService.ts, services/erp/categoriaService.ts,
 *             services/erp/codigoService.ts, services/erp/saborService.ts,
 *             lib/sabores.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { asignarCategoria } from '@/services/erp/categoriaService';
import { agregarCodigo, quitarCodigo } from '@/services/erp/codigoService';
import { guardarSabores } from '@/services/erp/saborService';
import { cambioSabores } from '@/lib/sabores';
import { guardarEscalas, obtenerFicha } from '@/services/erp/precioService';
import type { Escala, FichaProducto } from '@/types/precios';
import { useAsyncData } from './useAsyncData';

export function useFichaProducto(companyId: string | null, productoId: string) {
  const carga = useAsyncData<FichaProducto | null>(
    () => (companyId ? obtenerFicha(companyId, productoId) : Promise.resolve(null)),
    null,
    `${companyId ?? ''}:${productoId}`,
  );

  // La clave la trae el editor: si el toque se repite, el servidor
  // devuelve lo mismo en vez de cambiar dos veces.
  const guardarPrecios = async (clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => {
    if (!companyId) return;
    await guardarEscalas(companyId, clave, listaId, presentacionId, escalas);
    // Se pinta lo guardado al instante; la recarga trae el resto (precio
    // "desde 1" de la lista principal en la lista de productos).
    const nuevos = escalas.map((e) => ({
      price_list_id: listaId, presentation_id: presentacionId, variant_id: null, min_qty: e.minimo, price: e.precio,
    }));
    carga.establecer((f) => f && {
      ...f,
      precios: [...f.precios.filter((p) => p.price_list_id !== listaId || p.presentation_id !== presentacionId), ...nuevos],
    });
    carga.recargar();
  };

  const cambiarCategoria = async (categoriaId: string | null) => {
    if (!companyId) return;
    await asignarCategoria(companyId, productoId, categoriaId);
    carga.establecer((f) => f && { ...f, producto: { ...f.producto, categoriaId } });
  };

  // Códigos: se recarga la ficha para ver el código tal como quedó
  // (un UPC de 12 dígitos vuelve como EAN de 13).
  const nuevoCodigo = async (presentacionId: string, codigo: string | null) => {
    if (!companyId) return;
    await agregarCodigo(companyId, presentacionId, codigo);
    carga.recargar();
  };
  const sinCodigo = async (barcodeId: string) => {
    if (!companyId) return;
    await quitarCodigo(companyId, barcodeId);
    carga.recargar();
  };

  // Sabores escritos como «Nachbx, QSF Chil»: el error de forma se lanza aquí para que la hoja lo muestre.
  const nuevosSabores = async (texto: string) => {
    const cambio = carga.data ? cambioSabores(carga.data.producto, texto) : { error: 'El producto todavía no cargó.' };
    if ('error' in cambio) throw new Error(cambio.error);
    if (companyId) await guardarSabores(companyId, productoId, cambio).then(carga.recargar);
  };

  return { ...carga, guardarPrecios, cambiarCategoria, nuevoCodigo, sinCodigo, nuevosSabores };
}
