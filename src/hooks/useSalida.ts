/**
 * useSalida.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Cierra la sesión mostrando la despedida y luego va al acceso.
 *
 * POR QUÉ EXISTE: La sesión se borra antes de cambiar de página; sin esto la
 *            pantalla se queda sin empresa a la vista de quien sale.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/MarcoErp.tsx, components/layout/UserMenu.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, useState } from 'react';
import { RUTA_LOGIN, navegarConRecarga } from '@/lib/routes';

// Lo justo para que la despedida se alcance a ver.
const MINIMO_MS = 1500;
const esperar = (ms: number) => new Promise<void>((listo) => { setTimeout(listo, ms); });

export function useSalida(cerrarSesion: () => Promise<{ ok: boolean }>) {
  // El nombre se guarda aquí: al cerrar la sesión el perfil ya no está.
  const [despide, setDespide] = useState<string | null>(null);
  const enCurso = useRef(false);

  // Con «Atrás» el navegador puede devolver esta página tal como quedó: se manda al acceso.
  useEffect(() => {
    const alVolver = (e: PageTransitionEvent) => { if (e.persisted && enCurso.current) navegarConRecarga(RUTA_LOGIN); };
    window.addEventListener('pageshow', alVolver);
    return () => window.removeEventListener('pageshow', alVolver);
  }, []);

  const salir = async (nombre: string) => {
    if (enCurso.current) return;
    enCurso.current = true;
    setDespide(nombre);
    const [resultado] = await Promise.all([cerrarSesion(), esperar(MINIMO_MS)]);
    if (resultado.ok) return navegarConRecarga(RUTA_LOGIN);
    enCurso.current = false;
    setDespide(null);
  };

  return { despide, salir };
}
