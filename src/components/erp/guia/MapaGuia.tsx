/**
 * MapaGuia.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Todo lo que tiene la aplicación en una pantalla, con buscador
 *            y atajos a cada módulo.
 *
 * POR QUÉ EXISTE: Un cliente nuevo debe ver qué hay, dónde está y cómo se
 *            crea cada cosa, sin adivinar en el menú (dueño, 27-dic-2026).
 *
 * DEPENDE DE: lib/mapaGuia.ts, components/erp/guia/ModuloGuia.tsx
 * USADO EN:   components/erp/guia/PantallaGuia.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Search } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { armarMapa, buscarEnMapa, type ModuloMapa } from '@/lib/mapaGuia';
import type { EntradaNav } from '../gruposNavErp';
import { ModuloGuia } from './ModuloGuia';

function Indice({ mapa }: { mapa: ModuloMapa[] }) {
  return (
    <nav aria-label="Módulos de la guía" className="sin-barra flex gap-1.5 overflow-x-auto p-px lg:flex-wrap">
      {mapa.map((m) => (
        <a key={m.id} href={`#guia-${m.id}`} className="inline-flex min-h-11 flex-none items-center gap-1.5 rounded-full bg-surface px-3.5 text-sm font-medium text-dark ring-1 ring-line transition-colors hover:bg-track focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary lg:min-h-9">
          <m.Icon size={15} strokeWidth={1.75} className="text-primary dark:text-dark" aria-hidden /> {m.label}
        </a>
      ))}
    </nav>
  );
}

export function MapaGuia({ modulos }: { modulos: EntradaNav[] }) {
  const puede = useAccesoErp();
  const [texto, setTexto] = useState('');
  const mapa = useMemo(() => armarMapa(modulos, puede), [modulos, puede]);
  const visibles = buscarEnMapa(mapa, texto);
  return (
    <section aria-labelledby="mapa-guia" className="flex flex-col gap-3">
      <h2 id="mapa-guia" className="text-lg font-semibold tracking-tight">Todo lo que tiene EVI</h2>
      <Input type="search" aria-label="Buscar en la guía" placeholder="¿Qué necesita hacer?" icon={<Search size={17} aria-hidden />} value={texto} onChange={(e) => setTexto(e.target.value)} />
      {!texto.trim() && <Indice mapa={mapa} />}
      {visibles.length === 0 && <p className="rounded-sheet bg-surface px-4 py-8 text-center text-sm text-muted shadow-card ring-1 ring-line">Nada coincide. Intente con otra palabra.</p>}
      {visibles.map((m) => <ModuloGuia key={m.id} m={m} />)}
    </section>
  );
}
