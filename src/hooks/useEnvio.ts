/**
 * useEnvio.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Guardar un documento con su clave de intento: "enviando",
 *            el error en palabras de la tienda y una clave nueva al
 *            terminar bien.
 *
 * POR QUÉ EXISTE: La clave nace al abrir el formulario: un doble toque
 *            o una red lenta no guardan dos veces (la base devuelve el
 *            mismo documento).
 *
 * USADO EN:   hooks/useMovimientoInventario.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useCallback, useState } from 'react';
import { nuevoUuid } from '@/lib/uuid';

export function useEnvio() {
  const [clave, setClave] = useState(() => nuevoUuid());
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState<string | null>(null);
  // Estable: el aviso arma su temporizador con esta función.
  const cerrarError = useCallback(() => setError(null), []);
  const enviar = async (guardar: (clave: string) => Promise<unknown>): Promise<boolean> => {
    setEnviando(true);
    setError(null);
    try {
      await guardar(clave);
      setClave(nuevoUuid());
      return true;
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar.');
      return false;
    } finally {
      setEnviando(false);
    }
  };
  return { enviando, error, cerrarError, enviar };
}
