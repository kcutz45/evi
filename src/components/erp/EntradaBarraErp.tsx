/**
 * EntradaBarraErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Entrada de la barra lateral de PC fiel a
 *            referencia-barra-lateral.png: píldora elevada única en la
 *            pantalla activa, «Vender» en azul y árbol con curvas
 *            redondeadas (`├` / `└`) conectando cada hijo del grupo.
 *
 * POR QUÉ EXISTE: Separa el render de cada fila/grupo dejando a BarraErp
 *            solo el orden y cuál grupo está abierto. Usa `flex-none` en
 *            todas las filas para que nunca se aplasten al hacer scroll.
 *
 * DEPENDE DE: components/erp/gruposNavErp.ts
 * USADO EN:   components/erp/BarraErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { ChevronDown } from 'lucide-react';
import { cn } from '@/lib/cn';
import type { VinculadorGlobo } from './GloboBarraErp';
import type { EntradaNav } from './gruposNavErp';

interface EntradaBarraErpProps {
  entrada: EntradaNav;
  activo: string | undefined;
  compacta: boolean;
  abierto: boolean;
  contadores?: Record<string, number>;
  vincularGlobo?: VinculadorGlobo;
  onAlternar: () => void;
}

const BASE = 'group flex h-10 flex-none items-center gap-2.5 rounded-tile text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary';
const NORMAL = 'font-medium text-muted hover:bg-track/70 hover:text-dark';
const PILDORA_ACTIVA = 'bg-surface font-semibold text-dark shadow-card ring-1 ring-line';

function Contador({ valor }: { valor?: number }) {
  if (!valor || valor <= 0) return null;
  return (
    <span className="tabular rounded-md bg-primary-soft px-2 py-0.5 text-xs font-semibold leading-none text-primary">
      {valor}
    </span>
  );
}

function EnlaceDirecto({ entrada, activo, compacta, contadores, vincularGlobo }: Omit<EntradaBarraErpProps, 'abierto' | 'onAlternar'>) {
  const { href = '', label, descripcion, Icon, destacado } = entrada;
  const esActivo = activo === href;
  const estilo = destacado
    ? esActivo
      ? 'bg-primary font-semibold text-white shadow-card ring-2 ring-primary/30'
      : 'bg-primary font-semibold text-white shadow-card hover:bg-primary-dark'
    : esActivo
      ? PILDORA_ACTIVA
      : NORMAL;
  const globo = compacta && vincularGlobo ? vincularGlobo({ titulo: label, descripcion }) : undefined;
  return (
    <Link href={href} aria-current={esActivo ? 'page' : undefined} aria-label={compacta ? label : undefined} title={compacta && !vincularGlobo ? label : undefined}
      {...globo} className={cn(BASE, compacta ? 'justify-center' : 'px-3', destacado && 'my-1', estilo)}>
      <Icon size={17} strokeWidth={esActivo || destacado ? 2.1 : 1.7} className="flex-none motion-safe:transition-transform duration-150 group-hover:scale-105" aria-hidden />
      {!compacta && <span className="min-w-0 flex-1 truncate">{label}</span>}
      {!compacta && !destacado && <Contador valor={contadores?.[href]} />}
    </Link>
  );
}

function ListaHijos({ idLista, hijos, activo, contadores }: {
  idLista: string; hijos: NonNullable<EntradaNav['hijos']>; activo: string | undefined; contadores?: Record<string, number>;
}) {
  return (
    <ul id={idLista} className="relative mb-1.5 ml-[1.15rem] mt-0.5 flex flex-col gap-1 pl-4">
      {hijos.map((h, i) => {
        const esActivo = activo === h.href;
        const esPrimero = i === 0;
        const esUltimo = i === hijos.length - 1;
        return (
          <li key={h.href} className="relative">
            {!esUltimo && (
              <span aria-hidden className={cn('pointer-events-none absolute -left-4 bottom-0 border-l border-line', esPrimero ? '-top-1' : 'top-0')} />
            )}
            <span aria-hidden className={cn('pointer-events-none absolute -left-4 w-4 rounded-bl-lg border-b border-l border-line', esPrimero ? '-top-1 h-6' : 'top-0 h-5')} />
            <Link href={h.href} aria-current={esActivo ? 'page' : undefined}
              className={cn('flex h-9 items-center gap-2 rounded-tile px-3 text-sm transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary',
                esActivo ? PILDORA_ACTIVA : NORMAL)}>
              <span className="min-w-0 flex-1 truncate">{h.label}</span>
              <Contador valor={contadores?.[h.href]} />
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function EntradaBarraErp({ entrada, activo, compacta, abierto, contadores, vincularGlobo, onAlternar }: EntradaBarraErpProps) {
  const { id, label, descripcion, Icon, hijos } = entrada;
  if (!hijos) return <EnlaceDirecto entrada={entrada} activo={activo} compacta={compacta} contadores={contadores} vincularGlobo={vincularGlobo} />;
  const contieneActivo = hijos.some((h) => h.href === activo);
  if (compacta) {
    const globo = vincularGlobo ? vincularGlobo({ titulo: label, descripcion }) : undefined;
    return (
      <button type="button" onClick={onAlternar} aria-label={label} title={vincularGlobo ? undefined : label} aria-expanded={abierto}
        {...globo} className={cn(BASE, 'justify-center', contieneActivo || abierto ? PILDORA_ACTIVA : NORMAL)}>
        <Icon size={17} strokeWidth={contieneActivo ? 2.1 : 1.7} aria-hidden />
      </button>
    );
  }
  const idLista = `submenu-${id}`;
  return (
    <div className="flex-none">
      <button type="button" onClick={onAlternar} aria-expanded={abierto} aria-controls={idLista}
        className={cn(BASE, 'w-full px-3', contieneActivo || abierto ? 'font-semibold text-dark hover:bg-track/60' : NORMAL)}>
        <Icon size={17} strokeWidth={contieneActivo || abierto ? 2 : 1.7} className="flex-none motion-safe:transition-transform duration-150 group-hover:scale-105" aria-hidden />
        <span className="flex-1 truncate text-left">{label}</span>
        {contieneActivo && !abierto && <span className="size-1.5 flex-none rounded-full bg-primary" aria-hidden />}
        <ChevronDown size={15} aria-hidden className={cn('flex-none text-muted motion-safe:transition-transform duration-200', abierto && 'rotate-180')} />
      </button>
      {abierto && <ListaHijos idLista={idLista} hijos={hijos} activo={activo} contadores={contadores} />}
    </div>
  );
}
