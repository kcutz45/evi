/**
 * useAvisoAlSalir.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Mientras `activo` sea true, el navegador pregunta antes de
 *            cerrar o recargar la pestaña.
 *
 * POR QUÉ EXISTE: Los formularios de inventario (inicial, ajustes,
 *            mermas) pierden lo escrito si se cierra la pestaña sin
 *            confirmar. Nota: no cubre la navegación dentro de la app.
 *
 * USADO EN:   hooks/useInventarioInicial.ts, hooks/useMovimientoInventario.ts
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect } from 'react';

export function useAvisoAlSalir(activo: boolean) {
  useEffect(() => {
    if (!activo) return undefined;
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault();
    window.addEventListener('beforeunload', avisar);
    return () => window.removeEventListener('beforeunload', avisar);
  }, [activo]);
}
