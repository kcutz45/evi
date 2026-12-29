/**
 * usePedidos.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pedidos de la empresa (los más nuevos arriba): los
 *            abiertos aparte, cuáles van atrasados, qué producto es cada
 *            línea, y cerrar uno con motivo cuando lo que falta ya no va
 *            a llegar.
 *
 * POR QUÉ EXISTE: docs/ERP_PEDIDOS.md, paso D. La pantalla de Pedidos
 *            muestra qué está por llegar (con sus productos) y desde ahí
 *            se recibe.
 *
 * DEPENDE DE: services/erp/pedidoService.ts, services/erp/productoService.ts,
 *             lib/pedidos.ts, hooks/useAsyncData.ts
 * USADO EN:   app/(erp)/compras/pedidos/page.tsx, app/(erp)/compras/recibir/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { hoyGT } from '@/lib/dates';
import { atrasado, estaAbierto } from '@/lib/pedidos';
import { porSabor } from '@/lib/sabores';
import { cerrarPedido, listarPedidos, obtenerPedido } from '@/services/erp/pedidoService';
import { listarProductos } from '@/services/erp/productoService';
import type { Producto } from '@/types/catalogo';
import type { Proveedor } from '@/types/compras';
import type { Pedido } from '@/types/pedidos';
import { useAsyncData } from './useAsyncData';

interface DatosPedidos {
  pedidos: Pedido[];
  productos: Producto[];
}

const VACIO: DatosPedidos = { pedidos: [], productos: [] };

async function cargar(companyId: string): Promise<DatosPedidos> {
  const [pedidos, productos] = await Promise.all([listarPedidos(companyId), listarProductos(companyId)]);
  return { pedidos, productos };
}

function useCerrar(companyId: string | null, recargar: () => void) {
  const [cerrando, setCerrando] = useState(false);
  const [errorCerrar, setErrorCerrar] = useState<string | null>(null);
  // true = se cerró.
  const cerrar = async (p: Pedido, motivo: string): Promise<boolean> => {
    if (!companyId) return false;
    setCerrando(true);
    setErrorCerrar(null);
    try {
      await cerrarPedido(companyId, p.id, motivo);
      recargar();
      return true;
    } catch (err) {
      setErrorCerrar(err instanceof Error ? err.message : 'No se pudo cerrar el pedido.');
      return false;
    } finally {
      setCerrando(false);
    }
  };
  return { cerrar, cerrando, errorCerrar, limpiarErrorCerrar: () => setErrorCerrar(null) };
}

// sinCompradas: la pantalla Pedidos no lleva las compras en ruta (están en Por recibir e Historial).
export function usePedidos(companyId: string | null, proveedores: Proveedor[], sinCompradas = false) {
  const carga = useAsyncData<DatosPedidos>(() => (companyId ? cargar(companyId) : Promise.resolve(VACIO)), VACIO, companyId ?? '');
  const nombres = new Map(proveedores.map((p) => [p.id, p.nombre]));
  const pedidos = carga.data.pedidos.filter((p) => !sinCompradas || !p.seguimiento?.factura).map((p) => ({ ...p, proveedor: nombres.get(p.proveedorId) ?? '' }));
  const hoy = hoyGT();
  return {
    isLoading: carga.isLoading, error: carga.error, recargar: carga.recargar,
    data: pedidos,
    // Para nombrar cada línea: «100 fardo · Coca Jumbo».
    porVariante: porSabor(carga.data.productos),
    // Los que llegan antes (y los atrasados) primero.
    abiertos: pedidos.filter(estaAbierto).sort((a, b) => a.llega.localeCompare(b.llega)),
    anteriores: pedidos.filter((p) => !estaAbierto(p)),
    atrasados: pedidos.filter((p) => atrasado(p, hoy)).length,
    hoy,
    ...useCerrar(companyId, carga.recargar),
  };
}

// Un pedido para recibirlo (?pedido=ID en Recibir); sin id no carga nada.
export function usePedido(companyId: string, pedidoId: string | null) {
  return useAsyncData<Pedido | null>(() => (pedidoId ? obtenerPedido(companyId, pedidoId) : Promise.resolve(null)), null, `${companyId}-${pedidoId ?? ''}`);
}
