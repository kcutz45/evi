/**
 * MenuCrearErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón «+» de crear rápido: un menú corto con lo que más se
 *            crea (venta, recepción, factura de compra, pedido, producto,
 *            ajuste, cliente, proveedor) desde cualquier pantalla.
 *
 * POR QUÉ EXISTE: Crear sin abrir primero la lista del módulo, como el
 *            «+» de Alegra (docs/ALEGRA_ESTUDIO.md §3.2). Usa las mismas
 *            acciones que el buscador (lib/buscadorErp.ts).
 *
 * DEPENDE DE: lib/buscadorErp.ts
 * USADO EN:   components/erp/AccionesBarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { Plus } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { ACCIONES_CREAR } from '@/lib/buscadorErp';
import { cn } from '@/lib/cn';

// Cierra el menú al hacer clic afuera o con Esc (y devuelve el foco al botón).
function useCerrarAfuera(abierto: boolean, cerrar: () => void) {
  const zona = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!abierto) return;
    const alClic = (e: MouseEvent) => {
      if (!zona.current?.contains(e.target as Node)) cerrar();
    };
    const alTeclear = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      cerrar();
      zona.current?.querySelector('button')?.focus();
    };
    document.addEventListener('mousedown', alClic);
    document.addEventListener('keydown', alTeclear);
    return () => {
      document.removeEventListener('mousedown', alClic);
      document.removeEventListener('keydown', alTeclear);
    };
  }, [abierto, cerrar]);
  return zona;
}

// El menú se ubica contra la fila que lo contiene (AccionesBarraErp, `relative`):
// así ocupa todo el ancho de la barra y no se corta con su overflow-hidden.
export function MenuCrearErp() {
  const [abierto, setAbierto] = useState(false);
  const cerrar = () => setAbierto(false);
  const zona = useCerrarAfuera(abierto, cerrar);
  const idMenu = useId();
  const puede = useAccesoErp();
  return (
    <div ref={zona}>
      <button type="button" onClick={() => setAbierto((a) => !a)} aria-expanded={abierto} aria-controls={idMenu}
        aria-label="Crear" title="Crear (venta, producto, compra…)"
        className={cn('grid size-9 place-items-center rounded-tile transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
          abierto ? 'bg-fuerte text-fuerte-ink' : 'bg-surface text-dark ring-1 ring-line hover:bg-track')}>
        <Plus size={18} strokeWidth={2} aria-hidden />
      </button>
      {abierto && (
        <div id={idMenu} className="absolute inset-x-0 top-full z-50 mt-2 rounded-card bg-surface p-1.5 shadow-float ring-1 ring-line">
          <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium uppercase tracking-wide text-muted">Crear</p>
          <ul className="flex flex-col">
            {ACCIONES_CREAR.filter((a) => puede(a.href)).map((a) => (
              <li key={a.id}>
                <Link href={a.href} onClick={cerrar} className="flex flex-col rounded-tile px-2.5 py-2 hover:bg-light focus-visible:bg-light">
                  <span className="text-sm font-medium text-dark">{a.titulo}</span>
                  <span className="text-xs text-muted">{a.detalle}</span>
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
