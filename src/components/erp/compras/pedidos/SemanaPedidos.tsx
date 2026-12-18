/**
 * SemanaPedidos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los 7 días de la semana con lo que toca: a quién pedirle (o
 *            ir a comprar) y quién llega. Hoy resaltado. En PC, 7
 *            columnas; en celular, los días se deslizan de lado.
 *
 * POR QUÉ EXISTE: Ver la semana de un vistazo evita pedirle dos veces al
 *            mismo o quedarse sin producto porque se olvidó el día del
 *            preventista. En celular, apilar 7 días empujaba lo urgente
 *            fuera de vista (prueba de usuario con Codex). En celular la
 *            fila arranca en hoy, no en el lunes. Solo pinta.
 *
 * DEPENDE DE: lib/calendarioPedidos.ts
 * USADO EN:   components/erp/compras/pedidos/CalendarioPedidos.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ClipboardList, ShoppingBasket, Truck } from 'lucide-react';
import { useEffect, useRef } from 'react';
import { useDesbordeDerecho } from '@/hooks/useDesbordeDerecho';
import { cn } from '@/lib/cn';
import { DIAS_CORTOS, diaISO, type DiaCalendario, type EventoPedido } from '@/lib/calendarioPedidos';

export function ChipEvento({ e }: { e: EventoPedido }) {
  const llega = e.tipo === 'llega';
  const Icon = llega ? Truck : e.forma === 'mercado' ? ShoppingBasket : ClipboardList;
  const que = llega ? 'Llega' : e.forma === 'mercado' ? 'Comprar' : 'Pedir';
  return (
    // Lo que toca arriba y el nombre abajo, a todo el ancho: en la columna angosta de PC no se corta a media palabra.
    <li className={cn('flex flex-col rounded-tile border-l-4 px-2 py-1.5 text-xs font-medium',
      llega ? 'border-mint bg-mint-soft text-mint-ink dark:text-mint-dark' : 'border-primary bg-primary-soft text-dark')}>
      <span className={cn('flex items-center gap-1 font-semibold', !llega && 'text-primary')}>
        <Icon size={14} className="shrink-0" aria-hidden />{que}
      </span>
      <span className="break-words leading-tight">{e.proveedor}</span>
    </li>
  );
}

function Dia({ d, hoy }: { d: DiaCalendario; hoy: string }) {
  const esHoy = d.fecha === hoy;
  const pasado = d.fecha < hoy;
  const nombre = DIAS_CORTOS[diaISO(d.fecha) - 1];
  return (
    <section aria-label={`${nombre} ${Number(d.fecha.slice(8, 10))}${esHoy ? ', hoy' : ''}`} data-hoy={esHoy || undefined}
      className={cn('flex min-h-[6.5rem] w-44 flex-none snap-start flex-col overflow-hidden rounded-tile ring-1 xl:w-auto',
        esHoy ? 'bg-primary-soft/40 ring-primary' : 'ring-line', pasado && !esHoy ? 'bg-light text-muted' : !esHoy && 'bg-light/50')}>
      <p className={cn('flex items-center gap-1.5 border-b px-2.5 py-2', esHoy ? 'border-primary/20 bg-primary-soft/70 text-dark' : 'border-line bg-light')}>
        <span className={cn('text-xs font-medium uppercase tracking-wide', esHoy ? 'text-primary' : 'text-muted')}>{nombre}</span>
        <span className="tabular text-base font-semibold tracking-tight">{Number(d.fecha.slice(8, 10))}</span>
        {esHoy && <span className="ml-auto rounded-full bg-primary px-2 py-0.5 text-xs font-semibold text-white">Hoy</span>}
        {!esHoy && d.eventos.length > 0 && <span className="tabular ml-auto grid h-5 min-w-5 place-items-center rounded-full bg-surface px-1.5 text-xs font-semibold text-dark ring-1 ring-line">{d.eventos.length}</span>}
      </p>
      <div className="flex flex-1 flex-col p-2">
        {d.eventos.length === 0
          ? <p className="m-auto text-xs font-normal text-muted-soft"><span aria-hidden>—</span><span className="sr-only">Sin pendientes</span></p>
          : <ul className="flex flex-col gap-1.5">{d.eventos.map((e) => <ChipEvento key={`${e.tipo}-${e.proveedorId}`} e={e} />)}</ul>}
      </div>
    </section>
  );
}

export function SemanaPedidos({ dias, hoy }: { dias: DiaCalendario[]; hoy: string }) {
  const fila = useRef<HTMLDivElement>(null);
  const { hayMas, revisar } = useDesbordeDerecho(fila, dias.map((d) => d.fecha).join('|'));
  // Solo mueve la fila de lado (no la página): en PC no hay nada que mover.
  useEffect(() => {
    const el = fila.current;
    const dia = el?.querySelector<HTMLElement>('[data-hoy]');
    if (el && dia) el.scrollLeft = dia.offsetLeft - el.offsetLeft;
    revisar();
  }, [revisar]);
  return (
    <div className={cn('relative', hayMas && 'after:pointer-events-none after:absolute after:inset-y-0 after:right-0 after:w-8 after:bg-gradient-to-r after:from-transparent after:to-light xl:after:hidden')}>
      <div ref={fila} onScroll={revisar} className="-mx-1 flex snap-x gap-2 overflow-x-auto px-1 pb-2 motion-safe:animate-step-in xl:mx-0 xl:grid xl:grid-cols-7 xl:overflow-visible xl:px-0">
        {dias.map((d) => <Dia key={d.fecha} d={d} hoy={hoy} />)}
      </div>
    </div>
  );
}
