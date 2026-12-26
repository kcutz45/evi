/**
 * EsqueletoLista.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Filas grises con la forma de la lista mientras carga.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md: nunca un giro a pantalla completa
 *            dentro de un módulo; el usuario ve dónde va a aparecer.
 *
 * USADO EN:   components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */

const FILAS = ['a', 'b', 'c', 'd', 'e'];

export function EsqueletoLista() {
  return (
    <ul aria-busy="true" aria-label="Cargando" className="flex flex-col gap-2">
      {FILAS.map((k) => (
        <li key={k} className="flex items-center gap-4 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
          <span className="h-11 w-11 flex-none rounded-tile bg-track motion-safe:animate-pulse" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-3.5 w-2/5 rounded-full bg-track motion-safe:animate-pulse" />
            <span className="h-3 w-3/5 rounded-full bg-track motion-safe:animate-pulse" />
          </span>
          <span className="h-4 w-16 rounded-full bg-track motion-safe:animate-pulse" />
        </li>
      ))}
    </ul>
  );
}
