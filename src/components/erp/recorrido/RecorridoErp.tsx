/**
 * RecorridoErp.tsx
 *
 * PROPÓSITO:  Recorrido guiado: abre cada pantalla, señala dónde está en el menú
 *             y qué control se usa ahí.
 * POR QUÉ EXISTE: Quien entra por primera vez debe saber dónde encontrar cada
 *             cosa (dueño, 26-dic-2026). Solo pasa por lo que su rol puede abrir.
 * DEPENDE DE: hooks/useRecorrido.ts, hooks/useAccesoErp.ts, lib/recorrido.ts, gruposNavErp.ts
 * USADO EN:   components/erp/MarcoErp.tsx
 */
'use client';

import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo } from 'react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { useRecorrido } from '@/hooks/useRecorrido';
import { PARADAS } from '@/lib/recorrido';
import { RUTA_CONFIGURACION, RUTA_GUIA, RUTA_INICIO } from '@/lib/routes';
import { esDelEngranaje, GRUPOS_NAV } from '../gruposNavErp';
import { Senal } from './Senal';
import { TarjetaParada } from './TarjetaParada';

const MENU = 'nav[aria-label="Módulos"]';

// Lo administrativo está en el engranaje. Lo demás, del más preciso al más general: el enlace, su grupo (barra achicada) o «Más módulos» (celular).
function selectoresMenu(href: string, grupo?: string): string[] {
  if (esDelEngranaje(href)) return [`a[href="${RUTA_CONFIGURACION}"]`];
  return [`${MENU} a[href="${href}"]`, ...(grupo ? [`${MENU} [aria-label="${grupo}"]`] : []), `${MENU} button[aria-label="Más módulos"]`];
}

// ofrecer: se inicia solo. Quien configura la empresa tiene antes la práctica y lo inicia desde la guía.
export function RecorridoErp({ userId, ofrecer }: { userId: string; ofrecer: boolean }) {
  const { paso, vistos, ir, iniciar, terminar } = useRecorrido();
  const puede = useAccesoErp();
  const router = useRouter();
  const pathname = usePathname();
  const paradas = useMemo(() => PARADAS.filter((p) => puede(p.href)), [puede]);
  const parada = paso === null ? undefined : paradas[paso];
  const destino = parada?.href;

  // Se ofrece solo al llegar al Panel o a la Guía: nunca interrumpe una venta.
  useEffect(() => {
    if (ofrecer && paso === null && !vistos.includes(userId) && [RUTA_INICIO, RUTA_GUIA].includes(pathname)) iniciar();
  }, [ofrecer, paso, vistos, userId, pathname, iniciar]);

  useEffect(() => { if (destino) router.push(destino); }, [destino, router]);

  if (paso === null || !parada) return null;
  const grupo = GRUPOS_NAV.find((g) => g.hijos?.some((h) => h.href === parada.href))?.label;
  const cerrar = () => terminar(userId);
  return (
    <>
      <Senal selectores={selectoresMenu(parada.href, grupo)} />
      {parada.objetivo && pathname === parada.href && <Senal selectores={[parada.objetivo]} />}
      <TarjetaParada parada={parada} numero={paso + 1} total={paradas.length} grupo={grupo}
        onAnterior={paso > 0 ? () => ir(paso - 1) : undefined}
        onSiguiente={() => (paso + 1 < paradas.length ? ir(paso + 1) : cerrar())} onCerrar={cerrar} />
    </>
  );
}
