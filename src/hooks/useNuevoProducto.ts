/**
 * useNuevoProducto.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Asistente de "Nuevo producto" en 4 pasos (Qué es ·
 *            Presentaciones y códigos · Precio · Revisar): en qué paso
 *            va, qué pasos ya están hechos, sus errores y el envío.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (pasos con riel). No deja seguir
 *            con errores; los pasos hechos se pueden volver a abrir. La
 *            clave de intento nace al abrir el asistente: un doble toque
 *            en "Crear producto" no crea dos.
 *
 * DEPENDE DE: hooks/useFormaProducto.ts, lib/productoSchema.ts,
 *             services/erp/productoService.ts
 * USADO EN:   app/(erp)/productos/nuevo/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import {
  aNuevoProducto,
  costoEstimadoDe,
  erroresPrecios,
  erroresPresentaciones,
  erroresQueEs,
  type Errores,
} from '@/lib/productoSchema';
import { crearProducto } from '@/services/erp/productoService';
import { ponerCostoEstimado } from '@/services/erp/varianteService';
import { useFormaProducto, type BaseProducto } from './useFormaProducto';
import { nuevoUuid } from '@/lib/uuid';

export const TOTAL_PASOS = 4;

// base: tipo, unidad, categoría y presentación del producto anterior, al crear varios seguidos.
export function useNuevoProducto(companyId: string, conPrecios: boolean, base?: BaseProducto) {
  const borrador = useFormaProducto(base);
  const [paso, setPaso] = useState(0);
  const [hecho, setHecho] = useState(0);
  const [errores, setErrores] = useState<Errores>({});
  const [enviando, setEnviando] = useState(false);
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [clave] = useState(() => nuevoUuid());

  const erroresDelPaso = (n: number): Errores => {
    if (n === 0) return erroresQueEs(borrador.forma);
    if (n === 1) return erroresPresentaciones(borrador.filas);
    if (n === 2 && conPrecios) return erroresPrecios(borrador.filas);
    return {};
  };

  const seguir = () => {
    const encontrados = erroresDelPaso(paso);
    setErrores(encontrados);
    if (Object.keys(encontrados).length) return;
    setHecho((h) => Math.max(h, paso + 1));
    setPaso((p) => Math.min(p + 1, TOTAL_PASOS - 1));
  };

  const atras = () => { setErrores({}); setPaso((p) => Math.max(p - 1, 0)); };
  const irA = (n: number) => { if (n <= hecho) { setErrores({}); setPaso(n); } };

  // Devuelve el id del producto creado, o null si falló (el error queda en errorServidor).
  const crear = async (): Promise<string | null> => {
    setEnviando(true);
    setErrorServidor(null);
    try {
      const id = await crearProducto(companyId, clave, aNuevoProducto(borrador.forma, borrador.filas, conPrecios));
      const costo = conPrecios ? costoEstimadoDe(borrador.filas) : null;
      // Si el costo no se guarda, el producto ya existe: la ficha avisa «Sin costo» y se escribe ahí.
      if (costo !== null) await ponerCostoEstimado(companyId, id, costo).catch(() => undefined);
      return id;
    } catch (err) {
      setErrorServidor(err instanceof Error ? err.message : 'No fue posible crear el producto.');
      return null;
    } finally {
      setEnviando(false);
    }
  };

  return { ...borrador, paso, hecho, errores, enviando, errorServidor, seguir, atras, irA, crear };
}
