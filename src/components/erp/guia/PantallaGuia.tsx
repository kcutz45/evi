/**
 * PantallaGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Guía de inicio rápido: los pasos para comenzar a vender y
 *            un mapa de los módulos con lo que contiene cada uno.
 *
 * POR QUÉ EXISTE: Pedido del dueño (24-dic-2026): que un cliente nuevo
 *            entienda solo qué pertenece a cada módulo. El mapa sale del
 *            mismo menú (gruposNavErp.ts): nunca se desactualiza.
 *
 * DEPENDE DE: PasosArranque, gruposNavErp.ts, components/mascota/Gatita.tsx, lib/pasosArranque.ts
 * USADO EN:   app/(erp)/guia/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { BookOpen, Route } from 'lucide-react';
import Link from 'next/link';
import { Gatita } from '@/components/mascota/Gatita';
import { useRecorrido } from '@/hooks/useRecorrido';
import { RESUMEN_MODULO, type PasoArranque } from '@/lib/pasosArranque';
import { RUTA_INICIO } from '@/lib/routes';
import { ACCION_CABECERA, CabeceraPantalla } from '../CabeceraPantalla';
import { EsqueletoLista } from '../EsqueletoLista';
import type { EntradaNav } from '../gruposNavErp';
import { PasosArranque } from '../PasosArranque';

function TarjetaModulo({ modulo }: { modulo: EntradaNav }) {
  const enlaces = modulo.hijos ?? (modulo.href ? [{ href: modulo.href, label: 'Abrir' }] : []);
  return (
    <li className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line">
      <div className="flex items-start gap-3">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-primary-soft text-primary dark:text-dark" aria-hidden><modulo.Icon size={19} strokeWidth={1.75} /></span>
        <div className="min-w-0">
          <h3 className="font-semibold leading-tight">{modulo.label}</h3>
          <p className="mt-0.5 text-sm text-muted">{RESUMEN_MODULO[modulo.id]}</p>
        </div>
      </div>
      <div className="mt-auto flex flex-wrap gap-1.5">
        {enlaces.map((e) => (
          <Link key={e.href} href={e.href} aria-label={modulo.hijos ? undefined : `Abrir ${modulo.label}`}
            className="inline-flex min-h-11 items-center rounded-full px-3 text-xs font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-8">{e.label}</Link>
        ))}
      </div>
    </li>
  );
}

interface PantallaGuiaProps {
  pasos: PasoArranque[] | null;
  isLoading: boolean;
  error: string | null;
  modulos: EntradaNav[];
  onReintentar: () => void;
}

export function PantallaGuia({ pasos, isLoading, error, modulos, onReintentar }: PantallaGuiaProps) {
  const iniciar = useRecorrido((s) => s.iniciar);
  const completa = pasos?.every((p) => p.hecho);
  return (
    <div className="flex flex-col gap-4">
      <CabeceraPantalla volver={{ href: RUTA_INICIO, texto: 'Dashboard' }} Icon={BookOpen} titulo="Guía de inicio" frase="Conozca dónde se encuentra cada función." numeros={[]}
        accion={<button type="button" onClick={iniciar} className={ACCION_CABECERA}><Route size={17} aria-hidden /> Iniciar recorrido</button>} />
      {isLoading && !pasos && <EsqueletoLista />}
      {error && (
        <p role="alert" className="flex flex-wrap items-center justify-between gap-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink">
          {error}<button type="button" onClick={onReintentar} className="min-h-11 font-semibold underline lg:min-h-0">Reintentar</button>
        </p>
      )}
      {pasos && !completa && <PasosArranque pasos={pasos} />}
      {completa && <p className="flex items-center gap-3 rounded-card bg-mint-soft px-4 py-2 text-sm font-semibold text-mint-dark"><Gatita pose="feliz" className="h-14 w-auto" /> Configuración completa.</p>}
      <section aria-labelledby="mapa-modulos">
        <h2 id="mapa-modulos" className="mb-2.5 text-lg font-semibold tracking-tight">Módulos del sistema</h2>
        <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
          {modulos.filter((m) => RESUMEN_MODULO[m.id]).map((m) => <TarjetaModulo key={m.id} modulo={m} />)}
        </ul>
      </section>
    </div>
  );
}
