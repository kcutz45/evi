/**
 * CabeceraPantalla.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La cabecera violeta de una pantalla del ERP, en un solo
 *            bloque: volver, título, la frase del día, la acción
 *            principal y los números (que llevan a su sección o filtran).
 *
 * POR QUÉ EXISTE: Pedido del usuario (diciembre 2026): el título, la
 *            franja y los cuadros iban por separado y se comían media
 *            pantalla; lo de abajo (la semana) quedaba fuera de vista.
 *            Juntos ocupan la mitad. Solo pinta.
 *
 * USADO EN:   components/erp/compras/pedidos/CalendarioPedidos.tsx,
 *             components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { ArrowLeft, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { cn } from '@/lib/cn';

export interface NumeroCabecera {
  Icon: LucideIcon;
  valor: string;
  texto: string;
  // Dorado: algo que atender (atrasados, vencido, papeles).
  alerta?: boolean;
  onClick: () => void;
}

interface CabeceraPantallaProps {
  volver: { href: string; texto: string };
  Icon: LucideIcon;
  titulo: string;
  frase: string;
  detalle?: string;
  accion?: ReactNode;
  numeros: NumeroCabecera[];
}

function Numero({ n }: { n: NumeroCabecera }) {
  return (
    <button type="button" onClick={n.onClick} className={cn('flex min-w-0 flex-1 basis-[9rem] items-center gap-2.5 rounded-tile px-3 py-2 text-left transition',
      'hover:-translate-y-0.5 motion-reduce:transition-none motion-reduce:hover:translate-y-0',
      n.alerta ? 'bg-gold text-carbon' : 'bg-white/15 text-white hover:bg-white/25')}>
      <n.Icon size={18} className="flex-none opacity-90" aria-hidden />
      <span className="min-w-0">
        <span className="block text-lg font-black leading-none">{n.valor}</span>
        <span className="block truncate text-[11px] font-bold opacity-90">{n.texto}</span>
      </span>
    </button>
  );
}

export function CabeceraPantalla({ volver, Icon, titulo, frase, detalle, accion, numeros }: CabeceraPantallaProps) {
  return (
    <header className="flex flex-col gap-4 rounded-card bg-hero p-4 text-white shadow-glow-primary md:p-5">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-3">
        <div className="mr-auto min-w-[14rem]">
          <div className="flex flex-wrap items-center gap-2 text-sm font-bold">
            <Link href={volver.href} className="inline-flex items-center gap-1 opacity-80 hover:opacity-100"><ArrowLeft size={14} aria-hidden /> {volver.texto}</Link>
            <span className="opacity-50" aria-hidden>/</span>
            <span className="inline-flex items-center gap-1.5"><Icon size={16} aria-hidden /><h1 className="font-black">{titulo}</h1></span>
            {detalle && <span className="opacity-70">· {detalle}</span>}
          </div>
          <p className="mt-1 text-xl font-black leading-tight md:text-2xl">{frase}</p>
        </div>
        {accion}
      </div>
      <div className="flex flex-wrap gap-2">
        {numeros.map((n) => <Numero key={n.texto} n={n} />)}
      </div>
    </header>
  );
}

// El botón blanco de la acción principal, sobre el violeta.
export const ACCION_CABECERA = 'inline-flex h-11 items-center gap-2 rounded-tile bg-surface px-4 text-sm font-black text-primary transition hover:scale-[1.02] motion-reduce:hover:scale-100';
