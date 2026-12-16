/**
 * EntradaBarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Una entrada de la barra lateral del ERP: enlace directo
 *            o grupo que despliega su submenú (Compras ▾, Inventario ▾…).
 *
 * POR QUÉ EXISTE: La barra ahora tiene grupos; separar cómo se pinta
 *            cada entrada deja a BarraErp solo con el orden y el estado
 *            de cuál grupo está abierto.
 *
 * DEPENDE DE: components/erp/gruposNavErp.ts
 * USADO EN:   components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { EntradaNav } from './gruposNavErp';

interface EntradaBarraErpProps {
  entrada: EntradaNav;
  activo: string | undefined;
  compacta: boolean;
  abierto: boolean;
  onAlternar: () => void;
}

const BASE = 'flex h-9 items-center gap-2.5 rounded-tile text-sm transition-colors';
const NORMAL = 'font-normal text-white/60 hover:bg-white/[0.06] hover:text-white';
const ACTIVO = 'bg-white/[0.12] font-medium text-white';

function EnlaceDirecto({ entrada, activo, compacta }: Omit<EntradaBarraErpProps, 'abierto' | 'onAlternar'>) {
  const { href = '', label, Icon, destacado } = entrada;
  const esActivo = activo === href;
  const estilo = destacado && !esActivo ? 'bg-white font-medium text-carbon hover:bg-white/90' : esActivo ? ACTIVO : NORMAL;
  return (
    <Link href={href} aria-current={esActivo ? 'page' : undefined} aria-label={compacta ? label : undefined} title={compacta ? label : undefined}
      className={cn(BASE, compacta ? 'justify-center' : 'px-3', destacado && 'my-1', estilo)}>
      <Icon size={17} strokeWidth={esActivo || destacado ? 2 : 1.65} aria-hidden /> {!compacta && label}
    </Link>
  );
}

export function EntradaBarraErp({ entrada, activo, compacta, abierto, onAlternar }: EntradaBarraErpProps) {
  const { id, label, Icon, hijos } = entrada;
  if (!hijos) return <EnlaceDirecto entrada={entrada} activo={activo} compacta={compacta} />;
  const contieneActivo = hijos.some((h) => h.href === activo);
  // Compacta: no hay lugar para el submenú; el ícono lleva a la primera pantalla del grupo.
  if (compacta) {
    return (
      <Link href={hijos[0]?.href ?? ''} aria-label={label} title={label} className={cn(BASE, 'justify-center', contieneActivo ? ACTIVO : NORMAL)}>
        <Icon size={17} strokeWidth={contieneActivo ? 2 : 1.65} aria-hidden />
      </Link>
    );
  }
  const idLista = `submenu-${id}`;
  return (
    <div>
      <button type="button" onClick={onAlternar} aria-expanded={abierto} aria-controls={idLista}
        className={cn(BASE, 'w-full px-3', contieneActivo ? 'font-medium text-white' : NORMAL)}>
        <Icon size={17} strokeWidth={contieneActivo ? 2 : 1.65} aria-hidden />
        <span className="flex-1 text-left">{label}</span>
        <ChevronDown size={15} aria-hidden className={cn('text-white/45 transition-transform', abierto && 'rotate-180')} />
      </button>
      {abierto && (
        <ul id={idLista} className="mb-1 mt-0.5 flex flex-col gap-0.5 border-l border-white/10 pl-2 ml-[1.35rem]">
          {hijos.map((h) => (
            <li key={h.href}>
              <Link href={h.href} aria-current={activo === h.href ? 'page' : undefined}
                className={cn('flex h-8 items-center rounded-tile px-2.5 text-sm transition-colors', activo === h.href ? ACTIVO : NORMAL)}>
                {h.label}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
