/**
 * usePractica.ts
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo escrito y el paso actual de la práctica guiada.
 *
 * POR QUÉ EXISTE: Vive solo en memoria, a propósito: al cerrar la pantalla
 *            o recargarla se borra todo. No llama a ningún servicio.
 *
 * DEPENDE DE: lib/practica.ts
 * USADO EN:   components/erp/guia/practica/PantallaPractica.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useState } from 'react';
import { erroresPractica, PASOS_PRACTICA, PRACTICA_VACIA, type CampoPractica, type DatosPractica, type ErroresPractica } from '@/lib/practica';

export function usePractica(ejemplo: DatosPractica) {
  const [datos, setDatos] = useState<DatosPractica>(PRACTICA_VACIA);
  const [paso, setPaso] = useState(0);
  const [hecho, setHecho] = useState(0);
  const [errores, setErrores] = useState<ErroresPractica>({});

  const irA = (n: number) => { setErrores({}); setPaso(n); };
  const seguir = () => {
    const encontrados = erroresPractica(paso, datos);
    setErrores(encontrados);
    if (Object.keys(encontrados).length > 0) return;
    setHecho((h) => Math.max(h, paso + 1));
    setPaso((p) => Math.min(p + 1, PASOS_PRACTICA.length - 1));
  };
  const cambiar = (campo: CampoPractica, valor: string) => {
    setDatos((d) => ({ ...d, [campo]: valor }));
    setErrores((e) => ({ ...e, [campo]: undefined }));
  };
  const reiniciar = () => { setDatos(PRACTICA_VACIA); setHecho(0); irA(0); };
  // Llena solo los campos del paso actual.
  const llenar = (campos: readonly CampoPractica[]) => {
    setErrores({});
    setDatos((d) => ({ ...d, ...Object.fromEntries(campos.map((c) => [c, ejemplo[c]])) }));
  };

  return { datos, paso, hecho, errores, cambiar, llenar, seguir, atras: () => irA(Math.max(paso - 1, 0)), irA, reiniciar };
}
