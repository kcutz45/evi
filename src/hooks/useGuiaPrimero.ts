/**
 * useGuiaPrimero.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Decide a dónde va quien configura una empresa que aún no vende:
 *            sin productos, a la práctica guiada; con productos, a la guía.
 *
 * POR QUÉ EXISTE: La guía debe ser la primera pantalla (dueño, 27-dic-2026).
 *            Se lleva una sola vez por sesión y empresa: después, el
 *            Dashboard abre normal y el aviso muestra el paso siguiente.
 *
 * DEPENDE DE: hooks/useGuiaInicio.ts, lib/routes.ts
 * USADO EN:   app/(erp)/panel/page.tsx, app/(erp)/guia/**
 * ---------------------------------------------------------------
 */
'use client';

import { useRouter } from 'next/navigation';
import { useEffect, useState } from 'react';
import type { PasoArranque } from '@/lib/pasosArranque';
import { RUTA_GUIA, RUTA_PRACTICA } from '@/lib/routes';

const CLAVE = 'evi-guia-vista:';

function yaVista(companyId: string): boolean {
  try { return window.sessionStorage.getItem(CLAVE + companyId) === '1'; } catch { return true; }
}

function anotarVista(companyId: string) {
  try { window.sessionStorage.setItem(CLAVE + companyId, '1'); } catch { /* sin almacenamiento no se insiste */ }
}

// Quien ya entró a la guía por su cuenta no vuelve a ser llevado a ella.
export function useGuiaVista(companyId: string | null) {
  useEffect(() => { if (companyId) anotarVista(companyId); }, [companyId]);
}

// true mientras se decide o se va a la guía: evita que parpadee el Dashboard.
export function useGuiaPrimero(companyId: string | null, guia: { pasos: PasoArranque[] | null; isLoading: boolean }): boolean {
  const router = useRouter();
  const [vista, setVista] = useState<boolean | null>(null);
  useEffect(() => setVista(companyId ? yaVista(companyId) : true), [companyId]);
  const hecho = (id: string) => guia.pasos?.find((p) => p.id === id)?.hecho === true;
  const destino = !guia.pasos || hecho('venta') ? null : hecho('productos') ? RUTA_GUIA : RUTA_PRACTICA;
  const llevar = vista === false && !guia.isLoading && destino !== null;
  useEffect(() => {
    if (!llevar || !companyId || !destino) return;
    anotarVista(companyId);
    router.replace(destino);
  }, [llevar, companyId, destino, router]);
  return vista === null || (vista === false && guia.isLoading) || llevar;
}
