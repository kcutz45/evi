/**
 * CabeceraFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Cabecera compacta de una ficha (producto, proveedor, cliente): quién es, sus datos, sus botones y, a la derecha, un solo recuadro celeste con la cifra que importa.
 *
 * POR QUÉ EXISTE: El dueño (26-dic-2026): el bloque de color ocupaba media pantalla y no se entendía qué ver primero. Las tres fichas usan la misma jerarquía.
 *
 * DEPENDE DE: lucide-react, lib/cn.ts
 * USADO EN:   ficha/PerfilProducto, PerfilProveedor, PerfilCliente
 * ---------------------------------------------------------------
 */
import type { LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export const SIN_DATO = 'Sin registrar';

export interface DatoFicha { Icon: LucideIcon; texto: string; valor: string; href?: string }

function Dato({ d }: { d: DatoFicha }) {
  return (
    <div className="flex min-w-0 items-start gap-2">
      <d.Icon size={16} className="mt-0.5 flex-none text-primary dark:text-dark" aria-hidden />
      <div className="min-w-0">
        <dt className="text-xs text-muted">{d.texto}</dt>
        <dd className={cn('break-words text-sm font-medium', d.valor === SIN_DATO ? 'text-muted' : 'text-dark')}>
          {d.href ? <a href={d.href} className="underline-offset-2 hover:underline">{d.valor}</a> : d.valor}
        </dd>
      </div>
    </div>
  );
}

interface CabeceraFichaProps {
  etiqueta: string;
  imagen: ReactNode;
  titulo: string;
  insignias: ReactNode;
  datos: DatoFicha[];
  acciones?: ReactNode;
  // El recuadro celeste: saldo o existencia. El cliente lo lleva en su lateral.
  resumen?: ReactNode;
}

export function CabeceraFicha({ etiqueta, imagen, titulo, insignias, datos, acciones, resumen }: CabeceraFichaProps) {
  return (
    <section aria-label={etiqueta} className={cn('grid grid-cols-[minmax(0,1fr)] gap-4 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line', Boolean(resumen) && 'lg:grid-cols-[minmax(0,1fr)_20rem] lg:gap-x-6')}>
      <div className="flex min-w-0 flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          {imagen}
          <div className="flex min-w-0 flex-col items-start gap-1">
            <h1 className="max-w-full break-words text-xl font-semibold leading-tight tracking-tight text-dark md:text-2xl">{titulo}</h1>
            <div className="flex flex-wrap gap-1.5">{insignias}</div>
          </div>
        </div>
        {acciones && <div className="flex w-full flex-wrap gap-2 empty:hidden sm:w-auto [&>*]:flex-1 [&>*]:justify-center [&>*]:whitespace-nowrap sm:[&>*]:flex-none">{acciones}</div>}
      </div>
      {resumen && <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">{resumen}</div>}
      <dl className={cn('grid grid-cols-2 gap-3 border-t border-line pt-3.5', datos.length > 4 ? 'sm:grid-cols-3' : 'xl:grid-cols-4')}>
        {datos.map((d) => <Dato key={d.texto} d={d} />)}
      </dl>
    </section>
  );
}

interface ResumenCelesteProps {
  titulo: string;
  valor: string;
  detalle?: string;
  // Lo que requiere atención (vencido, bajo el mínimo): en dorado.
  aviso?: string;
  children?: ReactNode;
}

export function ResumenCeleste({ titulo, valor, detalle, aviso, children }: ResumenCelesteProps) {
  return (
    <div className="flex h-full flex-col justify-center gap-2.5 rounded-card bg-primary-soft p-3.5">
      <div>
        <h2 className="text-xs font-medium text-muted">{titulo}</h2>
        <p className="tabular text-2xl font-semibold leading-tight tracking-tight text-dark">{valor}</p>
        {detalle && <p className="text-xs text-muted">{detalle}</p>}
      </div>
      {aviso && <p className="rounded-tile bg-gold-soft px-2.5 py-1 text-xs font-medium text-gold-ink">{aviso}</p>}
      {children}
    </div>
  );
}

// Avance de 0 a 100: crédito utilizado o existencia contra el mínimo.
export function BarraFicha({ avance, atender = false }: { avance: number; atender?: boolean }) {
  return (
    <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 w-full rounded-full" aria-hidden>
      <rect width={100} height={4} className="fill-surface" />
      <rect width={avance} height={4} className={atender ? 'fill-gold' : 'fill-primary dark:fill-mint'} />
    </svg>
  );
}
