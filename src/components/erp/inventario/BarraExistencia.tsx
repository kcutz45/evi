/**
 * BarraExistencia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Barra de cuánto hay contra el mínimo: menta si alcanza,
 *            dorada si está bajo, con una rayita donde queda el mínimo.
 *
 * POR QUÉ EXISTE: Lo que se acaba se ve de un vistazo, sin leer
 *            números. En SVG: el ancho cambia sin estilos inline.
 *
 * USADO EN:   components/erp/inventario/TarjetaExistencia.tsx, FilaExistencia.tsx
 * ---------------------------------------------------------------
 */
import type { Existencia } from '@/types/inventario';

// Se llena hasta el doble del mínimo (o lo que haya, si es más).
export function BarraExistencia({ e }: { e: Existencia }) {
  const tope = Math.max(e.producto.minimo * 2, e.total, 1);
  const lleno = Math.min((Math.max(e.total, 0) / tope) * 100, 100);
  const marca = e.producto.minimo > 0 ? (e.producto.minimo / tope) * 100 : null;
  return (
    <svg viewBox="0 0 100 8" preserveAspectRatio="none" className="h-2 w-full" aria-hidden>
      <rect x="0" y="0" width="100" height="8" rx="4" className="fill-track" />
      <rect x="0" y="0" width={lleno} height="8" rx="4" className={e.bajo ? 'fill-gold' : 'fill-mint'} />
      {marca !== null && <rect x={marca} y="0" width="0.8" height="8" className="fill-dark" />}
    </svg>
  );
}
