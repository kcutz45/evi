/**
 * SelectorEmpresa.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Muestra en qué empresa se está trabajando y permite
 *            cambiarla (solo si el usuario tiene más de una).
 *
 * POR QUÉ EXISTE: Vender en la abarrotería con la caja de granos sería
 *            un error caro: la empresa activa siempre está a la vista,
 *            en grande (ERP_ESTUDIO §4.17).
 *
 * USADO EN:   components/erp/BarraErp.tsx, EncabezadoMovilErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Building2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { NOMBRE_RUBRO, type Empresa } from '@/types/erp';

interface SelectorEmpresaProps {
  empresas: Empresa[];
  activa: Empresa | null;
  onElegir: (empresaId: string) => void;
  oscuro?: boolean;
}

export function SelectorEmpresa({ empresas, activa, onElegir, oscuro = false }: SelectorEmpresaProps) {
  if (!activa) return null;
  const tono = oscuro ? 'bg-white/[0.06] text-white ring-1 ring-white/10' : 'bg-surface text-dark ring-1 ring-line';

  if (empresas.length < 2) {
    return (
      <div className={cn('flex items-center gap-2.5 rounded-tile px-3 py-2', tono)}>
        <Building2 size={16} strokeWidth={1.75} aria-hidden className="flex-none opacity-65" />
        <div className="min-w-0">
          <p className="truncate text-sm font-medium leading-tight">{activa.nombre}</p>
          <p className="text-xs font-normal opacity-55">{NOMBRE_RUBRO[activa.rubro]}</p>
        </div>
      </div>
    );
  }

  return (
    <label className={cn('flex items-center gap-2 rounded-tile px-3 py-1.5', tono)}>
      <Building2 size={16} strokeWidth={1.75} aria-hidden className="flex-none opacity-65" />
      <span className="sr-only">Empresa activa</span>
      <select
        value={activa.id}
        onChange={(e) => onElegir(e.target.value)}
        className="min-w-0 flex-1 cursor-pointer bg-transparent py-1 text-base lg:text-sm font-medium outline-none"
      >
        {empresas.map((e) => (
          <option key={e.id} value={e.id} className="text-dark">
            {e.nombre} · {NOMBRE_RUBRO[e.rubro]}
          </option>
        ))}
      </select>
    </label>
  );
}
