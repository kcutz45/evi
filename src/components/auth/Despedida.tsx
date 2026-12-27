/**
 * Despedida.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Despedida mientras se cierra la sesión.
 *
 * POR QUÉ EXISTE: Pedido del dueño (26-dic-2026): al salir se veía por un
 *            instante «Todavía no tiene empresa asignada».
 *
 * DEPENDE DE: PantallaSaludo
 * USADO EN:   components/erp/MarcoErp.tsx, components/layout/UserMenu.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { primerNombre } from '@/lib/primerNombre';
import { PantallaSaludo } from './PantallaSaludo';

export function Despedida({ nombre }: { nombre: string }) {
  const primero = primerNombre(nombre);
  return <PantallaSaludo titulo={`Hasta pronto${primero && `, ${primero}`}`} detalle="Cerrando su sesión…" />;
}
