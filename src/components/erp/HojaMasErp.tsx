/**
 * HojaMasErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja «Más» del celular y la tablet: todo el menú del ERP
 *            agrupado igual que la barra lateral de PC.
 *
 * POR QUÉ EXISTE: Abajo solo caben 4 accesos. Antes el resto se buscaba
 *            en las tarjetas del Panel; así Proveedores, Por pagar o
 *            Combos quedan a dos toques desde cualquier pantalla.
 *
 * DEPENDE DE: components/ui/MarcoHoja.tsx, components/erp/gruposNavErp.ts
 * USADO EN:   components/erp/NavInferiorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import Link from 'next/link';
import { useId } from 'react';
import { MarcoHoja } from '@/components/ui/MarcoHoja';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { cn } from '@/lib/cn';
import { gruposVisibles, type SubEntradaNav } from './gruposNavErp';

interface HojaMasErpProps {
  activo: string | undefined;
  onCerrar: () => void;
}

function EnlaceHoja({ entrada, activo, onCerrar }: { entrada: SubEntradaNav; activo: string | undefined; onCerrar: () => void }) {
  const esActivo = entrada.href === activo;
  return (
    <Link href={entrada.href} onClick={onCerrar} aria-current={esActivo ? 'page' : undefined}
      className={cn('flex min-h-11 items-center rounded-tile px-3 text-sm transition-colors',
        esActivo ? 'bg-light font-medium text-dark' : 'font-normal text-dark/80 hover:bg-light')}>
      {entrada.label}
    </Link>
  );
}

export function HojaMasErp({ activo, onCerrar }: HojaMasErpProps) {
  const idTitulo = useId();
  const visibles = gruposVisibles(useAccesoErp());
  const directos = visibles.filter((e) => !e.hijos);
  const grupos = visibles.filter((e) => e.hijos);
  return (
    <MarcoHoja onCerrar={onCerrar} tituloId={idTitulo} clasePanel="max-h-[85dvh]">
      <h2 id={idTitulo} className="text-lg font-semibold tracking-tight text-dark">Menú</h2>
      {/* Los enlaces sueltos van juntos arriba; los grupos, con su título, debajo. */}
      {directos.length > 0 && (
        <div className="mt-3 grid grid-cols-2 gap-1 sm:grid-cols-3">
          {directos.map(({ id, label, Icon, href = '' }) => (
            <Link key={id} href={href} onClick={onCerrar} aria-current={activo === href ? 'page' : undefined}
              className={cn('flex min-h-11 items-center gap-2 rounded-tile px-3 text-sm transition-colors',
                activo === href ? 'bg-light font-medium text-dark' : 'font-normal text-dark/80 hover:bg-light')}>
              <Icon size={16} aria-hidden /> {label}
            </Link>
          ))}
        </div>
      )}
      <div className={grupos.length <= 1 ? 'mt-4 grid gap-4' : 'mt-4 grid gap-4 md:grid-cols-2'}>
        {grupos.map(({ id, label, Icon, hijos = [] }) => (
          <section key={id} aria-label={label}>
            <p className="mb-1 flex items-center gap-2 px-3 text-xs font-medium uppercase tracking-wide text-muted">
              <Icon size={14} aria-hidden /> {label}
            </p>
            {hijos.map((h) => <EnlaceHoja key={h.href} entrada={h} activo={activo} onCerrar={onCerrar} />)}
          </section>
        ))}
      </div>
    </MarcoHoja>
  );
}
