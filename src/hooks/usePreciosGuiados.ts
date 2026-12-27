/**
 * usePreciosGuiados.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Borrador del panel «Cambiar precio»: forma elegida, montos,
 *            validación y guardado de las listas que cambian.
 *
 * POR QUÉ EXISTE: El panel solo pinta. Cada lista lleva su clave de intento:
 *            si una falla, al reintentar no se repite la que ya quedó.
 *
 * DEPENDE DE: lib/preciosGuiados.ts
 * USADO EN:   components/erp/precios/guiado/HojaPrecio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { MAX_ESCALAS } from '@/lib/constants';
import { borradorInicial, cambiosDePrecio, erroresBorrador, seQuitan, type BorradorPrecios, type ErroresPrecio } from '@/lib/preciosGuiados';
import { nuevoUuid } from '@/lib/uuid';
import type { Escala, FilaEscala, ListaPrecios, PrecioVigente } from '@/types/precios';

export type GuardarPrecio = (clave: string, listaId: string, presentacionId: string, escalas: Escala[]) => Promise<void>;

interface Opciones { listas: ListaPrecios[]; precios: PrecioVigente[]; presId: string; onGuardar: GuardarPrecio }

const nuevaRebaja = (): FilaEscala => ({ clave: nuevoUuid(), minimo: '', precio: '' });

// Cada campo del borrador, con su cambio.
function acciones(cambiar: (cambio: (x: BorradorPrecios) => BorradorPrecios) => void) {
  return {
    // Al elegir «por cantidad» ya aparece el primer renglón para llenar.
    elegir: (forma: BorradorPrecios['forma']) =>
      cambiar((x) => ({ ...x, forma, rebajas: forma === 'cantidad' && x.rebajas.length === 0 ? [nuevaRebaja()] : x.rebajas })),
    ponerRebaja: (clave: string, campo: 'minimo' | 'precio', valor: string) =>
      cambiar((x) => ({ ...x, rebajas: x.rebajas.map((f) => (f.clave === clave ? { ...f, [campo]: valor } : f)) })),
    ponerNormal: (normal: string) => cambiar((x) => ({ ...x, normal })),
    ponerLista: (id: string, v: string) => cambiar((x) => ({ ...x, porLista: { ...x.porLista, [id]: v } })),
    agregarRebaja: () => cambiar((x) => ({ ...x, rebajas: [...x.rebajas, nuevaRebaja()] })),
    quitarRebaja: (clave: string) => cambiar((x) => ({ ...x, rebajas: x.rebajas.filter((f) => f.clave !== clave) })),
  };
}

export function usePreciosGuiados({ listas, precios, presId, onGuardar }: Opciones) {
  const [b, setB] = useState<BorradorPrecios>(() => borradorInicial(listas, precios, presId));
  const [errores, setErrores] = useState<ErroresPrecio>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const claves = useRef<Record<string, string>>({});

  const cambiar = (cambio: (x: BorradorPrecios) => BorradorPrecios) => {
    setB(cambio);
    setErrores({});
    setErrorServidor(null);
    claves.current = {};
  };
  const guardar = async (): Promise<boolean> => {
    const encontrados = erroresBorrador(b);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return false;
    setEnviando(true);
    try {
      for (const c of cambiosDePrecio(b, listas, precios, presId)) {
        const clave = (claves.current[c.listaId] ??= nuevoUuid());
        await onGuardar(clave, c.listaId, presId, c.escalas);
      }
      return true;
    } catch (err) {
      setErrorServidor(err instanceof Error ? err.message : 'No fue posible guardar el precio.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return {
    b, errores, errorServidor, enviando, guardar, ...acciones(cambiar),
    aviso: seQuitan(b, listas, precios, presId),
    lleno: b.rebajas.length >= MAX_ESCALAS - 1,
  };
}

export type PreciosGuiados = ReturnType<typeof usePreciosGuiados>;
