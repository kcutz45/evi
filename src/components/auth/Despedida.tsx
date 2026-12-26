/**
 * Despedida.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Despedida mientras se cierra la sesión: la mascota se queda dormida.
 *
 * POR QUÉ EXISTE: Pedido del dueño (26-dic-2026): al salir se veía por un
 *            instante «Todavía no tiene empresa asignada».
 *
 * DEPENDE DE: PantallaMascota
 * USADO EN:   components/erp/MarcoErp.tsx, components/layout/UserMenu.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useState } from 'react';
import { primerNombre } from '@/lib/primerNombre';
import { PantallaMascota } from './PantallaMascota';

const SE_DUERME_MS = 650;

export function Despedida({ nombre }: { nombre: string }) {
  const [dormida, setDormida] = useState(false);
  useEffect(() => {
    const t = setTimeout(() => setDormida(true), SE_DUERME_MS);
    return () => clearTimeout(t);
  }, []);
  const primero = primerNombre(nombre);
  return <PantallaMascota titulo={`Hasta pronto${primero && `, ${primero}`}`} detalle="Cerrando su sesión…" dormida={dormida} />;
}
