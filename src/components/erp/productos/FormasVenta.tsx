/**
 * FormasVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «¿Cómo se vende?»: primero las formas habituales del rubro,
 *            las demás detrás de un botón, y la ayuda que explica cada una.
 *
 * POR QUÉ EXISTE: Pocas opciones y entendibles para cualquier negocio.
 *
 * DEPENDE DE: hooks/useEjemplos.ts, components/ui/Ayuda.tsx
 * USADO EN:   components/erp/productos/PasoQueEs.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronDown, Package, Pill, Scale, Wrench, type LucideIcon } from 'lucide-react';
import { useState } from 'react';
import { Ayuda } from '@/components/ui/Ayuda';
import { useEjemplos } from '@/hooks/useEjemplos';
import { cn } from '@/lib/cn';
import { AYUDA_TIPO, EXPLICA_TIPO, NOMBRE_TIPO, TIPOS_PRODUCTO, type TipoProducto } from '@/types/catalogo';

const ICONO: Record<TipoProducto, LucideIcon> = { presentacion: Package, peso: Scale, medicamento: Pill, servicio: Wrench };

interface FormasVentaProps { tipo: TipoProducto | '' | null; error?: string; onTipo: (tipo: TipoProducto) => void }

function Opcion({ t, activo, onTipo }: { t: TipoProducto; activo: boolean; onTipo: FormasVentaProps['onTipo'] }) {
  const Icon = ICONO[t];
  return (
    <button type="button" role="radio" aria-checked={activo} onClick={() => onTipo(t)}
      className={cn('flex items-start gap-3 rounded-tile p-3.5 text-left ring-1 transition focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
        activo ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface ring-line hover:ring-dark')}>
      <Icon size={20} strokeWidth={1.9} className="mt-0.5 flex-none" aria-hidden />
      <span>
        <span className="block text-sm font-semibold">{NOMBRE_TIPO[t]}</span>
        <span className={cn('block text-xs font-normal', activo ? 'text-fuerte-ink/70' : 'text-muted')}>{AYUDA_TIPO[t]}</span>
      </span>
    </button>
  );
}

export function FormasVenta({ tipo, error, onTipo }: FormasVentaProps) {
  const { tipos } = useEjemplos();
  const [todas, setTodas] = useState(false);
  // La elegida siempre se ve, aunque no sea habitual del rubro.
  const visibles = todas ? [...tipos, ...TIPOS_PRODUCTO.filter((t) => !tipos.includes(t))] : [...tipos, ...TIPOS_PRODUCTO.filter((t) => t === tipo && !tipos.includes(t))];
  return (
    <div className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Cómo se vende" className="grid grid-cols-1 gap-2 sm:grid-cols-2">
        {visibles.map((t) => <Opcion key={t} t={t} activo={t === tipo} onTipo={onTipo} />)}
      </div>
      {error && <p className="text-xs font-medium text-gold-dark">{error}</p>}
      <div className="flex flex-col items-start gap-2">
        {visibles.length < TIPOS_PRODUCTO.length && (
          <button type="button" onClick={() => setTodas(true)}
            className="inline-flex min-h-11 items-center gap-1.5 rounded-full px-3 text-sm font-medium text-muted hover:bg-track hover:text-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
            <ChevronDown size={16} aria-hidden /> Ver otras formas de venta
          </button>
        )}
        <Ayuda texto="¿Cuál debo elegir?" puntos={visibles.map((t) => ({ titulo: NOMBRE_TIPO[t], texto: EXPLICA_TIPO[t] }))} />
      </div>
    </div>
  );
}
