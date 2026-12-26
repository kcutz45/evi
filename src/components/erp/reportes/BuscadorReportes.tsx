/**
 * BuscadorReportes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Campo donde se escribe qué reporte se necesita; muestra los que coinciden y los abre.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): «venir y escribir reporte de tal cosa».
 *
 * DEPENDE DE: lib/buscadorReportes.ts, ui/Input
 * USADO EN:   app/(erp)/reportes-erp/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { useState, type FocusEvent, type KeyboardEvent } from 'react';
import { Input } from '@/components/ui/Input';
import { useAccesoErp } from '@/hooks/useAccesoErp';
import { buscarReportes } from '@/lib/buscadorReportes';
import { cn } from '@/lib/cn';
import { hoyGT } from '@/lib/dates';

const MAXIMO = 6;
const ID_LISTA = 'reportes-encontrados';

export function BuscadorReportes() {
  const router = useRouter();
  const puede = useAccesoErp();
  const [texto, setTexto] = useState('');
  const [abierto, setAbierto] = useState(false);
  const [activo, setActivo] = useState(0);
  const lista = buscarReportes(texto, hoyGT(), puede).slice(0, MAXIMO);
  const alSalir = (e: FocusEvent<HTMLDivElement>) => { if (!e.currentTarget.contains(e.relatedTarget)) setAbierto(false); };
  const tecla = (e: KeyboardEvent) => {
    const paso = e.key === 'ArrowDown' ? 1 : e.key === 'ArrowUp' ? -1 : 0;
    if (paso !== 0) { e.preventDefault(); setAbierto(true); setActivo((i) => Math.max(0, Math.min(lista.length - 1, i + paso))); }
    if (e.key === 'Escape') setAbierto(false);
    const elegido = lista[activo];
    if (e.key === 'Enter' && abierto && elegido) { e.preventDefault(); setAbierto(false); router.push(elegido.href); }
  };
  return (
    <div className="relative w-full print:hidden" onBlur={alSalir} onKeyDown={tecla}>
      <Input aria-label="Buscar un reporte" placeholder="¿Qué reporte necesita? Ej. ventas de ayer" icon={<Search size={16} aria-hidden />} autoComplete="off"
        role="combobox" aria-expanded={abierto} aria-controls={ID_LISTA} aria-activedescendant={abierto && lista[activo] ? `${ID_LISTA}-${activo}` : undefined}
        value={texto} onFocus={() => setAbierto(true)} onClick={() => setAbierto(true)} onChange={(e) => { setTexto(e.target.value); setActivo(0); setAbierto(true); }} />
      {abierto && (
        <div className="absolute inset-x-0 top-full z-30 mt-2 overflow-hidden rounded-sheet bg-surface p-1.5 shadow-float ring-1 ring-line">
          {lista.length === 0 && <p role="status" className="p-3 text-sm text-muted">Ningún reporte coincide. Intente con otra palabra, como ventas, compras o clientes.</p>}
          <ul id={ID_LISTA} role="listbox" aria-label="Reportes">
            {lista.map((r, i) => (
              <li key={r.id} id={`${ID_LISTA}-${i}`} role="option" aria-selected={i === activo}>
                <Link href={r.href} tabIndex={-1} onClick={() => setAbierto(false)}
                  className={cn('flex min-h-12 items-center gap-3 rounded-tile px-3 py-2 hover:bg-primary-soft', i === activo && 'bg-primary-soft')}>
                  <span className="min-w-0 flex-1"><span className="block text-sm font-semibold text-dark">{r.titulo}</span><span className="block text-xs text-muted">{r.detalle}</span></span>
                  <ChevronRight size={16} className="flex-none text-muted" aria-hidden />
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
