/**
 * HojaMasErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Más» del celular y la tablet: lista de filas (ícono,
 *            nombre y flecha ›) agrupada por módulo según gruposNavErp.
 *
 * POR QUÉ EXISTE: Punto 87b de docs/ANTIGRAVITY_TAREAS.md (referencia
 *            referencia-menu-movil.webp): la píldora inferior deja solo
 *            lo diario y todo lo demás queda ordenado a un toque.
 *
 * DEPENDE DE: components/ui/MarcoHoja.tsx, components/erp/gruposNavErp.ts
 * USADO EN:   components/erp/NavInferiorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useId } from 'react';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import { gruposVisibles, type EntradaNav, type SubEntradaNav } from './gruposNavErp';

interface HojaMasErpProps {
  activo: string | undefined;
  onCerrar: () => void;
}

function EnlaceFila({ href, label, esActivo, onCerrar, Icon }: {
  href: string; label: string; esActivo: boolean; onCerrar: () => void; Icon?: EntradaNav['Icon'];
}) {
  return (
    <Link href={href} onClick={onCerrar} aria-current={esActivo ? 'page' : undefined}
      className={cn(
        'flex min-h-11 items-center gap-3 px-3.5 text-sm transition-colors duration-150',
        esActivo ? 'bg-primary-soft font-semibold text-primary' : 'font-normal text-dark hover:bg-light',
      )}>
      {Icon && <Icon size={17} strokeWidth={esActivo ? 2.1 : 1.75} className={esActivo ? 'text-primary' : 'text-muted'} aria-hidden />}
      <span className="min-w-0 flex-1 truncate">{label}</span>
      <ChevronRight size={16} className={esActivo ? 'text-primary' : 'text-muted-soft'} aria-hidden />
    </Link>
  );
}

function BloqueGrupo({ grupo, activo, onCerrar }: { grupo: EntradaNav; activo: string | undefined; onCerrar: () => void }) {
  const hijos: SubEntradaNav[] = grupo.hijos ?? [];
  return (
    <section aria-label={grupo.label} className="flex flex-col gap-1">
      <p className="flex items-center gap-1.5 px-1 text-xs font-medium uppercase tracking-wide text-muted">
        <grupo.Icon size={13} aria-hidden /> {grupo.label}
      </p>
      <div className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
        {hijos.map((h) => <EnlaceFila key={h.href} href={h.href} label={h.label} esActivo={h.href === activo} onCerrar={onCerrar} />)}
      </div>
    </section>
  );
}

export function HojaMasErp({ activo, onCerrar }: HojaMasErpProps) {
  const idTitulo = useId();
  const visibles = gruposVisibles(useAccesoErp());
  const directos = visibles.filter((e) => !e.hijos);
  const grupos = visibles.filter((e) => e.hijos);
  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} clasePanel="max-h-[85dvh] pb-24">
      <h2 id={idTitulo} className="text-lg font-semibold tracking-tight text-dark">Menú</h2>
      <div className="mt-3 flex flex-col gap-3.5">
        {directos.length > 0 && (
          <div className="divide-y divide-line overflow-hidden rounded-card bg-surface ring-1 ring-line">
            {directos.map((d) => <EnlaceFila key={d.id} href={d.href ?? ''} label={d.label} Icon={d.Icon} esActivo={activo === d.href} onCerrar={onCerrar} />)}
          </div>
        )}
        <div className={cn('grid gap-3.5', grupos.length > 1 && 'md:grid-cols-2')}>
          {grupos.map((g) => <BloqueGrupo key={g.id} grupo={g} activo={activo} onCerrar={onCerrar} />)}
        </div>
      </div>
    </MarcoHoja>
  );
}
