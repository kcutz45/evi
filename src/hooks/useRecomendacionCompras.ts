/**
 * useRecomendacionCompras.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los datos y las acciones de la Recomendación de compras:
 *            qué falta, qué tan urgente es, cuánto se sugiere y a qué
 *            proveedor se le compró la última vez.
 *
 * POR QUÉ EXISTE: Junta inventario, pedidos en ruta, ventas de 30 días
 *            y últimas compras; la pantalla solo pinta.
 *
 * DEPENDE DE: hooks/useInventario.ts, hooks/usePedidos.ts, hooks/useProveedores.ts,
 *             hooks/useCostoPapel.ts, services/erp/ventasRecientesService.ts,
 *             lib/queComprar.ts, lib/armarRecomendacion.ts
 * USADO EN:   app/(erp)/compras/que-comprar/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useMemo, useState } from 'react';
import { armarRecomendacion, DIAS_VENTAS } from '@/lib/armarRecomendacion';
import { sumarDias } from '@/lib/calendarioPedidos';
import { hoyGT } from '@/lib/dates';
import { listaQueComprar } from '@/lib/queComprar';
import type { ProductoRecomendado } from '@/lib/recomendacionCompras';
import { rutaCompraConProductos, rutaPedidoConProductos } from '@/lib/routes';
import { cargarVendidoPorVariante } from '@/services/erp/ventasRecientesService';
import { useAsyncData } from './useAsyncData';
import { useUltimasCompras } from './useCostoPapel';
import { useInventario } from './useInventario';
import { usePedidos } from './usePedidos';
import { useProveedores } from './useProveedores';
import type { DatosInventario } from '@/types/inventario';
import type { Proveedor } from '@/types/compras';

const SIN_VENTAS = new Map<string, number>();

function useVendido(companyId: string) {
  const hoy = hoyGT();
  return useAsyncData(() => cargarVendidoPorVariante(companyId, sumarDias(hoy, -DIAS_VENTAS), hoy), SIN_VENTAS, `${companyId}:${hoy}`);
}

/**
 * Lo recomendado con un inventario y unos proveedores que la pantalla ya cargó: así Nueva compra y
 * Nuevo pedido no vuelven a pedirlos (useSugerenciasProveedor).
 */
export function useItemsRecomendados(companyId: string, datos: DatosInventario, proveedores: Proveedor[]) {
  const pedidos = usePedidos(companyId, proveedores);
  const vendido = useVendido(companyId);
  const ultimas = useUltimasCompras(companyId, datos.productos);
  const items = useMemo(() => {
    const { existencias, productos, ubicaciones } = datos;
    return armarRecomendacion(listaQueComprar(existencias, pedidos.data, productos), { existencias, ubicaciones, vendido: vendido.data, ultimas });
  }, [datos, pedidos.data, vendido.data, ultimas]);
  return {
    items,
    isLoading: pedidos.isLoading || vendido.isLoading,
    error: pedidos.error ?? vendido.error,
    recargar: () => { pedidos.recargar(); vendido.recargar(); },
  };
}

export function useRecomendacionCompras(companyId: string) {
  const inventario = useInventario(companyId);
  const proveedores = useProveedores(companyId);
  const reco = useItemsRecomendados(companyId, inventario.data, proveedores.data);
  const { items } = reco;
  const [cantidades, setCantidades] = useState<Record<string, number>>({});
  const [excluidos, setExcluidos] = useState<Set<string>>(() => new Set());
  // Lo que va al pedido o a la compra: los productos de ese grupo que no se quitaron, con su cantidad.
  const elegidos = (grupo: readonly ProductoRecomendado[]) => grupo.filter((it) => !excluidos.has(it.productoId))
    .map((it) => ({ id: it.productoId, cantidad: cantidades[it.productoId] ?? it.cantidadSugerida }));
  return {
    items, cantidades, excluidos,
    isLoading: inventario.isLoading || reco.isLoading,
    error: inventario.error ?? reco.error,
    recargar: () => { inventario.recargar(); reco.recargar(); },
    cambiarCantidad: (id: string, valor: number) => setCantidades((c) => ({ ...c, [id]: valor })),
    quitar: (id: string) => setExcluidos((s) => new Set([...s, id])),
    hrefPedido: (grupo: readonly ProductoRecomendado[], proveedorId: string | null) => rutaPedidoConProductos(elegidos(grupo), proveedorId),
    hrefCompra: (grupo: readonly ProductoRecomendado[], proveedorId: string | null) => rutaCompraConProductos(elegidos(grupo), proveedorId),
  };
}

export type RecomendacionCompras = ReturnType<typeof useRecomendacionCompras>;
