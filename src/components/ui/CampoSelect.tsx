/**
 * CampoSelect.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lista desplegable con etiqueta, ayuda y error, con el mismo
 *            aspecto que Input.
 *
 * POR QUÉ EXISTE: Unidad, rubro, condición de venta… Cada formulario
 *            armaba su <select> con clases repetidas.
 *
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useId } from 'react';
import { cn } from '@/lib/cn';

export interface OpcionSelect {
  valor: string;
  texto: string;
  // Si viene, las opciones se agrupan bajo este título (<optgroup>).
  grupo?: string;
}

// Respeta el orden de llegada: los grupos salen en el orden en que aparecen.
function agrupar(opciones: OpcionSelect[]): [string, OpcionSelect[]][] {
  const grupos = new Map<string, OpcionSelect[]>();
  opciones.forEach((o) => grupos.set(o.grupo ?? '', [...(grupos.get(o.grupo ?? '') ?? []), o]));
  return Array.from(grupos.entries());
}

function Opciones({ opciones }: { opciones: OpcionSelect[] }) {
  const grupos = agrupar(opciones);
  const pintar = (lista: OpcionSelect[]) => lista.map((o) => <option key={o.valor} value={o.valor}>{o.texto}</option>);
  if (grupos.length === 1) return <>{pintar(opciones)}</>;
  return <>{grupos.map(([g, lista]) => <optgroup key={g} label={g}>{pintar(lista)}</optgroup>)}</>;
}

interface CampoSelectProps {
  label: string;
  value: string;
  opciones: OpcionSelect[];
  onChange: (valor: string) => void;
  hint?: string;
  error?: string;
  disabled?: boolean;
}

export function CampoSelect({ label, value, opciones, onChange, hint, error, disabled }: CampoSelectProps) {
  const id = useId();
  const mensaje = error ?? hint;
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-bold text-muted">{label}</label>
      <select
        id={id}
        value={value}
        disabled={disabled}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={Boolean(error)}
        className={cn(
          'rounded-tile bg-surface px-3.5 py-3 text-base lg:text-sm font-bold text-dark ring-1 ring-line outline-none',
          'focus:ring-primary disabled:opacity-60',
          error && 'ring-gold',
        )}
      >
        <Opciones opciones={opciones} />
      </select>
      {mensaje && <span className={cn('text-xs font-bold', error ? 'text-gold-dark' : 'text-muted-soft')}>{mensaje}</span>}
    </div>
  );
}
