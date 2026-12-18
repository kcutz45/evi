// TEMPORAL: la borra Claude al revisar la decimocuarta ronda
/**
 * page.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ruta temporal /muestra-compra-instante para revisar el
 *            diseño del flujo único de compra al instante con su pago.
 *
 * POR QUÉ EXISTE: Punto 80 de docs/ANTIGRAVITY_TAREAS.md.
 *
 * DEPENDE DE: VistaMuestraCompraInstante.tsx
 * USADO EN:   Uso interno de diseño (bloqueada en producción)
 * ---------------------------------------------------------------
 */
import { notFound } from 'next/navigation';
import { VistaMuestraCompraInstante } from './VistaMuestraCompraInstante';

export default function MuestraCompraInstantePage() {
  if (process.env.NODE_ENV === 'production') notFound();
  return <VistaMuestraCompraInstante />;
}
