/**
 * page.tsx (muestra-compras)
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruta temporal /muestra-compras en desarrollo para validar
 *            Nueva compra, En ruta y Recomendación de compras sin tocar
 *            Supabase.
 *
 * POR QUÉ EXISTE: Puntos 68, 69 y 70 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * USADO EN:   Solo pruebas locales (/muestra-compras)
 * ---------------------------------------------------------------
 */
// TEMPORAL: la borra Claude al revisar la duodécima ronda

import { notFound } from 'next/navigation';
import { VistaMuestraCompras } from './VistaMuestraCompras';

export default function PaginaMuestraCompras() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <VistaMuestraCompras />;
}
