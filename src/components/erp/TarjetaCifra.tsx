/**
 * TarjetaCifra.tsx
 *
 * PROPÓSITO:  Tarjeta con ícono, monto grande y una línea de detalle; la destacada va
 *             en celeste claro.
 * POR QUÉ EXISTE: La misma cifra del Dashboard para los resúmenes de Compras, Proveedor
 *             y Reportes: todas las pantallas siguen un solo estilo (26-dic-2026).
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   compras/inicio/TableroCompras.tsx, reportes/analisis/*
 */
import type { LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';

export interface CifraResumen {
  titulo: string;
  valor: string;
  detalle: string;
  Icon: LucideIcon;
  // Pastilla junto al monto: un cambio o algo por atender.
  marca?: { texto: string; tono: 'sube' | 'aviso' | 'neutro' };
}

const TONO = { sube: 'bg-mint-soft text-mint-dark', aviso: 'bg-gold-soft text-gold-ink', neutro: 'bg-light text-muted' } as const;

function TarjetaCifra({ c, destacada }: { c: CifraResumen; destacada: boolean }) {
  return (
    <div className={cn('flex min-w-0 flex-col rounded-sheet p-3.5 shadow-card ring-1 md:p-5', destacada ? 'bg-primary-soft text-dark ring-primary/15' : 'bg-surface text-dark ring-line')}>
      <div className="flex items-center justify-between gap-2">
        <span className={'text-sm font-medium leading-snug text-muted'}>{c.titulo}</span>
        <span className={cn('hidden size-10 flex-none place-items-center rounded-full sm:grid', destacada ? 'bg-surface text-primary' : 'bg-primary-soft text-primary dark:text-dark')}><c.Icon size={18} aria-hidden /></span>
      </div>
      <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="tabular min-w-0 break-words text-xl font-semibold leading-tight tracking-tight md:text-2xl">{c.valor}</p>
        {c.marca && <span className={cn('tabular rounded-full px-2 py-0.5 text-xs font-semibold', TONO[c.marca.tono])}>{c.marca.texto}</span>}
      </div>
      <p className={'mt-auto pt-1.5 text-xs leading-snug text-muted'}>{c.detalle}</p>
    </div>
  );
}

const COLUMNAS: Record<number, string> = { 1: 'xl:grid-cols-1', 2: 'xl:grid-cols-2', 3: 'xl:grid-cols-3', 4: 'xl:grid-cols-4' };

// destacar=false cuando la pantalla ya tiene su bloque celeste (fichas).
export function TarjetasCifra({ cifras, etiqueta, destacar = true }: { cifras: CifraResumen[]; etiqueta: string; destacar?: boolean }) {
  return (
    <section aria-label={etiqueta} className={cn('grid grid-cols-2 gap-2.5 md:gap-3', COLUMNAS[cifras.length] ?? 'xl:grid-cols-4')}>
      {cifras.map((c, i) => <TarjetaCifra key={c.titulo} c={c} destacada={destacar && i === 0} />)}
    </section>
  );
}
