/**
 * HojaAtajos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Hoja de referencia de atajos de teclado del ERP agrupados
 *            por pantalla, con cada tecla pintada como <kbd> legible en
 *            claro y oscuro.
 *
 * POR QUÉ EXISTE: Punto 59 de docs/ANTIGRAVITY_TAREAS.md (Idea 11 de
 *            Alegra): deja lista la pieza visual de «Atajos de teclado»
 *            sin conectarla todavía a teclas ni botones.
 *
 * DEPENDE DE: components/ui/Hoja.tsx, components/ui/Button.tsx,
 *             lib/atajosErp.ts
 * USADO EN:   components/erp/MarcoErp.tsx (abre con «?», Ctrl+/ o BotonAtajos)
 * ---------------------------------------------------------------
 */
'use client';

import { Fragment } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { ATAJOS_ERP, type AtajoTeclado, type GrupoAtajos } from '@/lib/atajosErp';

interface HojaAtajosProps {
  grupos?: readonly GrupoAtajos[];
  onCerrar: () => void;
}

const TECLA =
  'inline-flex min-w-7 items-center justify-center rounded-md bg-surface px-2 py-1 font-mono text-xs font-semibold text-dark shadow-card ring-1 ring-line';

function Combinacion({ teclas }: { teclas: readonly string[] }) {
  const unir = teclas.some((t) => t === 'Ctrl' || t === 'Shift' || t === 'Alt' || t === '⌘');
  return (
    <span className="flex flex-none flex-wrap items-center justify-end gap-1">
      {teclas.map((t, i) => (
        <Fragment key={`${t}-${i}`}>
          {i > 0 && (
            <span className="text-xs font-medium text-muted-soft" aria-hidden>
              {unir ? '+' : '/'}
            </span>
          )}
          <kbd className={TECLA}>{t}</kbd>
        </Fragment>
      ))}
    </span>
  );
}

function FilaAtajo({ atajo }: { atajo: AtajoTeclado }) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-2.5">
      <span className="min-w-0 flex-1 text-sm font-normal text-dark">{atajo.que}</span>
      <Combinacion teclas={atajo.teclas} />
    </li>
  );
}

function BloqueGrupo({ grupo }: { grupo: GrupoAtajos }) {
  return (
    <section className="flex flex-col gap-1.5" aria-label={grupo.grupo}>
      <h3 className="text-xs font-medium uppercase tracking-wide text-muted">{grupo.grupo}</h3>
      <ul className="divide-y divide-line rounded-tile bg-light px-3.5 ring-1 ring-line">
        {grupo.atajos.map((a) => (
          <FilaAtajo key={`${grupo.grupo}-${a.teclas.join('-')}-${a.que}`} atajo={a} />
        ))}
      </ul>
    </section>
  );
}

export function HojaAtajos({ grupos = ATAJOS_ERP, onCerrar }: HojaAtajosProps) {
  return (
    <Hoja
      tamano="medio"
      titulo="Atajos de teclado"
      subtitulo="Utilice el teclado en PC para trabajar más rápido sin soltar el lector."
      onCerrar={onCerrar}
    >
      <div className="flex flex-col gap-4">
        {grupos.map((g) => (
          <BloqueGrupo key={g.grupo} grupo={g} />
        ))}
      </div>
      <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex justify-end border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
        <Button type="button" variant="primary" onClick={onCerrar}>
          Cerrar
        </Button>
      </div>
    </Hoja>
  );
}
