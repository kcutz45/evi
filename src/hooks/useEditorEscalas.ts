/**
 * useEditorEscalas.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Borrador de las escalas de una presentación mientras se
 *            editan: agregar, cambiar, quitar, validar y enviar.
 *
 * POR QUÉ EXISTE: El editor solo pinta. La clave de intento nace al
 *            abrir el editor y se renueva si el usuario cambia algo
 *            después de un error.
 *
 * DEPENDE DE: lib/precios.ts, lib/constants.ts
 * USADO EN:   components/erp/precios/EditorEscalas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useRef, useState } from 'react';
import { MAX_ESCALAS } from '@/lib/constants';
import { aEscalas, erroresEscalas, type ErroresEscalas } from '@/lib/precios';
import type { Escala, FilaEscala } from '@/types/precios';
import { nuevoUuid } from '@/lib/uuid';

type Guardar = (clave: string, escalas: Escala[]) => Promise<void>;

export function useEditorEscalas(inicial: Escala[], principal: boolean, onGuardar: Guardar) {
  const siguiente = useRef(1);
  const nueva = (minimo: string, precio: string): FilaEscala => ({ clave: `e${siguiente.current++}`, minimo, precio });
  const [filas, setFilas] = useState<FilaEscala[]>(() => (
    inicial.length ? inicial.map((e) => nueva(String(e.minimo), e.precio.toFixed(2))) : [nueva('1', '')]
  ));
  const [errores, setErrores] = useState<ErroresEscalas>({});
  const [errorServidor, setErrorServidor] = useState<string | null>(null);
  const [enviando, setEnviando] = useState(false);
  const clave = useRef(nuevoUuid());

  const tocar = (cambio: (f: FilaEscala[]) => FilaEscala[]) => {
    setFilas(cambio);
    setErrorServidor(null);
    clave.current = nuevoUuid();
  };
  const cambiar = (c: string, campo: 'minimo' | 'precio', valor: string) =>
    tocar((fs) => fs.map((f) => (f.clave === c ? { ...f, [campo]: valor } : f)));
  const agregar = () => tocar((fs) => (fs.length >= MAX_ESCALAS ? fs : [...fs, nueva('', '')]));
  const quitar = (c: string) => tocar((fs) => fs.filter((f) => f.clave !== c));

  const guardar = async (): Promise<boolean> => {
    const encontrados = erroresEscalas(filas, principal);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return false;
    setEnviando(true);
    try {
      await onGuardar(clave.current, aEscalas(filas));
      return true;
    } catch (err) {
      setErrorServidor(err instanceof Error ? err.message : 'No se pudo guardar.');
      return false;
    } finally {
      setEnviando(false);
    }
  };

  return { filas, errores, errorServidor, enviando, cambiar, agregar, quitar, guardar, lleno: filas.length >= MAX_ESCALAS };
}
