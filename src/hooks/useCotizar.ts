/**
 * useCotizar.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de compra del día y sus acciones: dejar para cotizar, agregar al ticket y quitar.
 *
 * POR QUÉ EXISTE: El producto sale del ticket solo cuando ya quedó en la lista, para no perderlo.
 *
 * DEPENDE DE: services/erp/cotizarService.ts, lib/cotizar.ts
 * USADO EN:   components/erp/compras/comprar/FlujoComprar.tsx (los tres recorridos)
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cotizadoPorOtros, itemsPorCotizar, lineaCotizada, listaDelDia, type PorCotizar } from '@/lib/cotizar';
import { anotarCotizacion, listarCotizaciones, quitarCotizacion } from '@/services/erp/cotizarService';
import type { Producto } from '@/types/catalogo';
import type { LineaRecepcion } from '@/types/compras';
import type { Cotizacion } from '@/types/cotizar';
import type { DatosInventario } from '@/types/inventario';
import { useAsyncData } from './useAsyncData';
import { useEnvio } from './useEnvio';
import type { LineasRecepcion } from './useRecepcion';

const NINGUNA: Cotizacion[] = [];

// Al guardar la compra el ticket queda vacío y la base ya sacó lo comprado.
function useRecargarAlVaciar(cuantas: number, recargar: () => void) {
  const hubo = useRef(false);
  useEffect(() => {
    if (cuantas === 0 && hubo.current) recargar();
    hubo.current = cuantas > 0;
  }, [cuantas, recargar]);
}

export function useCotizar(companyId: string, datos: DatosInventario, l: LineasRecepcion & { proveedorId: string }) {
  // null: la base todavía no la tiene o no se pudo leer; no se ofrece.
  const { data, recargar, establecer } = useAsyncData<Cotizacion[] | null>(() => listarCotizaciones(companyId).catch(() => null), null, companyId);
  const envio = useEnvio();
  const [aviso, setAviso] = useState<string | null>(null);
  const { cerrarError } = envio;
  const cerrarAviso = useCallback(() => { setAviso(null); cerrarError(); }, [cerrarError]);
  useRecargarAlVaciar(l.lineas.length, recargar);
  const todas = data ?? NINGUNA;
  const guardar = (accion: () => Promise<void>) => envio.enviar(async () => {
    await accion();
    establecer(await listarCotizaciones(companyId));
  });
  const despues = async (lineas: LineaRecepcion[], producto: Producto) => {
    const items = itemsPorCotizar(lineas, producto);
    if (!items) { setAviso('Complete el producto antes de dejarlo para cotizar.'); return; }
    if (!await guardar(() => anotarCotizacion(companyId, l.proveedorId || null, items))) return;
    lineas.forEach((x) => l.quitar(x.clave));
    setAviso('Quedó en la lista del día');
  };
  return {
    disponible: data !== null, enviando: envio.enviando, aviso: envio.error ?? aviso, cerrarAviso, despues,
    lista: listaDelDia(todas, datos.productos, l.lineas),
    agregar: (x: PorCotizar) => l.cargar([lineaCotizada(x, datos, l.papel, l.proveedorId), ...l.lineas]),
    quitar: (x: PorCotizar) => { void guardar(() => quitarCotizacion(companyId, x.cotizacion.id)); },
    deOtros: (linea: LineaRecepcion, producto: Producto) => cotizadoPorOtros(todas, linea, producto, l.proveedorId),
  };
}

export type Cotizar = ReturnType<typeof useCotizar>;
