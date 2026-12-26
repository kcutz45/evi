/**
 * TarjetaPrecios.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una presentación con sus precios en la lista elegida:
 *            "Desde 1 · Q2.50", "Desde 12 · Q2.25 (10% menos)". Con
 *            permiso, el botón Editar abre el editor en el mismo lugar.
 *
 * POR QUÉ EXISTE: Fase 2b. Se ve de un vistazo si la presentación
 *            tiene precio y si hay rebaja por cantidad.
 *
 * DEPENDE DE: lib/precios.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/precios/PreciosProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Pencil } from 'lucide-react';
import { useState } from 'react';
import { Badge } from '@/components/ui/Badge';
import { nombrePresentable } from '@/lib/catalogo';
import { formatCurrency } from '@/lib/formatCurrency';
import { ahorroPorcentaje } from '@/lib/precios';
import type { PresentacionProducto } from '@/types/catalogo';
import type { Escala } from '@/types/precios';
import { EditorEscalas } from './EditorEscalas';

interface TarjetaPreciosProps {
  presentacion: PresentacionProducto;
  escalas: Escala[];
  principal: boolean;
  // "Q10.00 por bolsa" para comparar presentaciones; null en la de 1.
  porUnidad: string | null;
  // La presentación sale más cara que sus sueltas con escala.
  aviso: string | null;
  puedeEditar: boolean;
  className?: string;
  onGuardar: (clave: string, escalas: Escala[]) => Promise<void>;
}

function Escalas({ escalas, principal }: { escalas: Escala[]; principal: boolean }) {
  if (escalas.length === 0) {
    return principal
      ? <Badge tone="gold">Sin precio</Badge>
      : <p className="text-xs font-medium text-muted">Usa el precio de la lista principal</p>;
  }
  const base = escalas.find((x) => x.minimo === 1)?.precio;
  return (
    <ul className="flex flex-wrap gap-2">
      {escalas.map((x) => {
        const ahorro = ahorroPorcentaje(base, x.precio);
        return (
          <li key={x.minimo} className="rounded-tile bg-light px-3 py-2">
            <span className="block text-xs font-medium uppercase tracking-wide text-muted">Desde {x.minimo}</span>
            <span className="text-sm font-semibold">{formatCurrency(x.precio)}</span>
            {ahorro && <span className="ml-1.5 text-xs font-medium text-mint-dark">−{ahorro}%</span>}
          </li>
        );
      })}
    </ul>
  );
}

export function TarjetaPrecios({ presentacion, escalas, principal, porUnidad, aviso, puedeEditar, className, onGuardar }: TarjetaPreciosProps) {
  const [editando, setEditando] = useState(false);
  return (
    <li className={`flex flex-col gap-3 rounded-card bg-surface p-4 ring-1 ring-line ${className ?? ''}`}>
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="truncate font-semibold">{nombrePresentable(presentacion.nombre)}</p>
          <p className="text-xs font-normal text-muted">Trae {presentacion.factor} · {presentacion.codigos[0] ?? 'Sin código'}</p>
          {porUnidad && <p className="text-xs font-medium text-muted">Sale a {porUnidad}</p>}
        </div>
        {puedeEditar && !editando && (
          <button type="button" onClick={() => setEditando(true)} aria-label={`Editar precios de ${presentacion.nombre}`}
            className="inline-flex h-9 flex-none items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark">
            <Pencil size={14} aria-hidden /> Editar
          </button>
        )}
      </div>
      {editando
        ? <EditorEscalas presentacion={presentacion.nombre} inicial={escalas} principal={principal}
            onGuardar={onGuardar} onCerrar={() => setEditando(false)} />
        : <Escalas escalas={escalas} principal={principal} />}
      {aviso && !editando && <p className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink">{aviso}</p>}
    </li>
  );
}
