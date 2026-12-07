/**
 * ModoEdicion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Botón "Editar" de una pantalla y, mientras se edita, una
 *            franja dorada que lo avisa con el botón "Terminar".
 *
 * POR QUÉ EXISTE: Las pantallas del ERP se abren para consultar. Los
 *            lápices, archivar y los selects aparecen solo al tocar
 *            Editar, así nadie cambia algo por accidente. Al salir de la
 *            pantalla vuelve a modo consulta. Los permisos reales los
 *            pone la base (RLS y RPC); esto evita los toques sin querer.
 *
 * USADO EN:   components/erp/precios/FichaProducto.tsx,
 *             components/erp/precios/ListasPrecios.tsx,
 *             components/erp/categorias/Categorias.tsx,
 *             components/erp/productos/ListaProductos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Pencil } from 'lucide-react';
import { CRECE } from './movimiento';

interface ModoEdicionProps {
  editando: boolean;
  onCambiar: (editando: boolean) => void;
  // Qué se cambia ("el producto", "las categorías"): va en el aviso.
  que: string;
}

export function BotonEditar({ editando, onCambiar }: Omit<ModoEdicionProps, 'que'>) {
  if (editando) return null;
  return (
    <button type="button" onClick={() => onCambiar(true)}
      className="inline-flex min-h-11 flex-none items-center gap-2 rounded-tile bg-surface px-4 text-sm font-medium text-dark shadow-card ring-1 ring-line transition-colors hover:bg-track md:h-10 md:min-h-0">
      <Pencil size={15} strokeWidth={1.75} aria-hidden /> Editar
    </button>
  );
}

export function AvisoEdicion({ editando, onCambiar, que }: ModoEdicionProps) {
  if (!editando) return null;
  return (
    <div role="status" className={`flex flex-wrap items-center justify-between gap-3 rounded-card bg-gold-soft px-4 py-3 ring-1 ring-gold-dark/20 ${CRECE}`}>
      <p className="flex items-center gap-2 text-sm font-medium text-gold-ink">
        <Pencil size={15} strokeWidth={1.75} aria-hidden /> Estás editando {que}. Cada cambio se guarda al momento y queda en la bitácora.
      </p>
      <button type="button" onClick={() => onCambiar(false)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-fuerte px-3.5 text-sm font-medium text-fuerte-ink transition-colors hover:bg-fuerte-soft md:h-9 md:min-h-0">
        <Check size={15} aria-hidden /> Terminar
      </button>
    </div>
  );
}
