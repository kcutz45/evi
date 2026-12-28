/**
 * useAsyncData.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Carga un dato asíncrono y expone { data, isLoading,
 *            error, recargar }.
 *
 * POR QUÉ EXISTE: Cada hook de datos (balance, movimientos, eventos)
 *            repetía los mismos tres useState y el cuidado de no
 *            actualizar un componente desmontado. Cuando entre TanStack
 *            Query (§1.3, prioridad media) se reemplaza solo este archivo.
 *
 * USADO EN:   hooks/useMonthlySummary.ts, useMovements.ts, useActiveEvents.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { guardarMemoria, leerMemoria } from '@/lib/memoria';

// clave: si cambia (ej. el mes elegido), se vuelve a cargar solo.
// recordar: nombre con que se guarda en el dispositivo; la próxima vez se pinta
// eso primero (sin «Cargando») y se cambia al llegar lo nuevo.
export function useAsyncData<T>(cargar: () => Promise<T>, inicial: T, clave = '', recordar?: string) {
  const [data, setData] = useState<T>(inicial);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  // Cambiar este número vuelve a ejecutar la carga (recargar()).
  const [version, setVersion] = useState(0);
  // Al cambiar la clave hay un render antes del efecto: sin esto se pintaba
  // como «ya cargado y vacío» y parpadeaba la pantalla equivocada.
  const [claveVista, setClaveVista] = useState(clave);
  // La función llega nueva en cada render; guardarla en un ref evita
  // recargar sin fin y deja el efecto atado solo a `version`.
  const cargarRef = useRef(cargar);
  cargarRef.current = cargar;
  const inicialRef = useRef(inicial);
  const vistaRef = useRef<{ clave: string; version: number }>({ clave: '', version: -1 });

  useEffect(() => {
    let isActive = true;
    // Al recargar a mano no: ya hay algo en pantalla y podría ser más nuevo.
    const esRecarga = vistaRef.current.clave === clave && vistaRef.current.version !== version;
    vistaRef.current = { clave, version };
    const previo = recordar && !esRecarga ? leerMemoria<T>(recordar) : null;
    // Sin nada recordado no puede quedar lo de otra empresa mientras carga o si falla.
    if (previo !== null) setData(previo);
    else if (recordar && !esRecarga) setData(inicialRef.current);
    setIsLoading(previo === null);
    setClaveVista(clave);
    cargarRef
      .current()
      .then((resultado) => {
        if (!isActive) return;
        setData(resultado);
        setError(null);
        if (recordar) guardarMemoria(recordar, resultado);
      })
      .catch((err: unknown) => {
        if (isActive) setError(err instanceof Error ? err.message : 'Ocurrió un error inesperado.');
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });
    return () => {
      isActive = false;
    };
  }, [version, clave, recordar]);

  const recargar = useCallback(() => setVersion((v) => v + 1), []);

  // establecer: cambiar el dato sin volver a consultar (ej. agregar a la
  // lista la categoría recién creada, sin esperar otra carga).
  return { data, isLoading: isLoading || claveVista !== clave, error, recargar, establecer: setData };
}
