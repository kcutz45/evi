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
 *             services/erp/codigoService.ts, services/erp/varianteService.ts,
 *             hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/productos/[id]/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { listarCombos } from '@/services/erp/comboService';
import { cambiarVendible } from '@/services/erp/historialProductoService';
import { asignarCategoria } from '@/services/erp/categoriaService';
import { agregarCodigo, quitarCodigo } from '@/services/erp/codigoService';
import { ponerCostoEstimado } from '@/services/erp/varianteService';
import { guardarPresentacion, quitarPresentacion } from '@/services/erp/presentacionService';
import { guardarEscalas, obtenerFicha } from '@/services/erp/precioService';
import type { Escala, FichaProducto } from '@/types/precios';
import type { PresentacionAGuardar } from '@/lib/presentaciones';
import { useAsyncData } from './useAsyncData';

// Un combo activo con algo no disponible fallaría al cobrar: se avisa antes.
// Quien no puede ver los combos sigue adelante sin este aviso.
async function comboQueLoUsa(companyId: string, presentaciones: string[]): Promise<string | null> {
  const combos = await listarCombos(companyId).catch(() => []);
  const usa = combos.find((c) => c.estado === 'activa' && c.items.some((i) => presentaciones.includes(i.presentacionId)));
  return usa?.nombre ?? null;
}

type CargaFicha = ReturnType<typeof useAsyncData<FichaProducto | null>>;

function useDisponibilidad(companyId: string | null, carga: CargaFicha) {
  return async (presentaciones: string[], vendible: boolean) => {
    if (!companyId || presentaciones.length === 0) return;
    const combo = vendible ? null : await comboQueLoUsa(companyId, presentaciones);
    if (combo) throw new Error(`Forma parte del combo activo «${combo}». Pause primero el combo.`);
    await cambiarVendible(companyId, presentaciones, vendible);
    carga.establecer((f) => f && {
      ...f,
      producto: { ...f.producto, presentaciones: f.producto.presentaciones.map((p) => (presentaciones.includes(p.id) ? { ...p, vendible } : p)) },
    });
  };
}

function usePresentaciones(companyId: string | null, productoId: string, carga: CargaFicha) {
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
  const eliminarPresentacion = async (presentacionId: string) => {
    if (!companyId) return;
    await quitarPresentacion(companyId, presentacionId);
    carga.establecer((f) => f && { ...f, producto: { ...f.producto, presentaciones: f.producto.presentaciones.filter((p) => p.id !== presentacionId) } });
    carga.recargar();
  };
  const ponerPresentacion = async (clave: string, p: PresentacionAGuardar) => {
    if (!companyId) return;
    await guardarPresentacion(companyId, clave, productoId, p);
    carga.recargar();
  };
  return { nuevoCodigo, sinCodigo, presentaciones: { guardar: ponerPresentacion, eliminar: eliminarPresentacion } };
}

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

  // Solo sin existencia (la base lo revisa): la primera compra lo reemplaza.
  const estimarCosto = async (costo: number) => {
    if (!companyId) return;
    await ponerCostoEstimado(companyId, productoId, costo);
    carga.recargar();
  };

  return { ...carga, ...usePresentaciones(companyId, productoId, carga), guardarPrecios, cambiarCategoria, estimarCosto, ponerVendible: useDisponibilidad(companyId, carga) };
}
