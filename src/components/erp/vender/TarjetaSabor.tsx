/**
 * TarjetaSabor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Tarjeta dual (teclado + táctil) para elegir la cantidad de
 *            un sabor: tocar el nombre suma +1 en pantallas táctiles, y
 *            su único campo numérico permanece montado siempre (sin
 *            perder el foco al pasar de 0 a N) para que Tab avance al
 *            siguiente sabor y Enter agregue al instante.
 *
 * POR QUÉ EXISTE: Montar un input distinto para 0 y >0 desmontaba el
 *            nodo DOM al teclear el primer dígito, borrando el foco y
 *            rompiendo tanto Tab como Enter. Un solo input estable
 *            mantiene el flujo fluido sin ruido visual en 0.
 *
 * DEPENDE DE: lib/cn.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx,
 *             components/erp/vender/HojaVenderCombo.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Minus, Plus } from 'lucide-react';
import type { KeyboardEvent } from 'react';
import { cn } from '@/lib/cn';

interface TarjetaSaborProps {
  id: string;
  nombre: string;
  detalle: string;
  cantidad: number;
  maximo: number;
  sinStock: boolean;
  inputRef?: (el: HTMLInputElement | null) => void;
  onCambiar: (siguiente: number) => void;
}

const BTN = 'grid size-7 flex-none place-items-center rounded-[8px] bg-light text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-35';

function tecladoNumero(e: KeyboardEvent<HTMLInputElement>, cantidad: number, maximo: number, onCambiar: (n: number) => void) {
  if (e.key === 'ArrowUp') { e.preventDefault(); onCambiar(Math.min(maximo, cantidad + 1)); }
  if (e.key === 'ArrowDown') { e.preventDefault(); onCambiar(Math.max(0, cantidad - 1)); }
}

export function TarjetaSabor({ id, nombre, detalle, cantidad, maximo, sinStock, inputRef, onCambiar }: TarjetaSaborProps) {
  const puedeSumar = !sinStock && cantidad < maximo;
  const activa = cantidad > 0;
  const cambiarTexto = (raw: string) => onCambiar(Math.min(maximo, Number(raw.replace(/\D/g, '')) || 0));

  return (
    <li className={cn(
      'flex min-h-[56px] items-center justify-between gap-2 rounded-tile px-3 py-2 transition-colors',
      activa ? 'bg-surface shadow-card ring-2 ring-fuerte' : 'bg-light ring-1 ring-line hover:ring-fuerte/35',
      sinStock && !activa && 'opacity-45',
    )}>
      <button type="button" tabIndex={-1} disabled={!puedeSumar} onClick={() => onCambiar(cantidad + 1)}
        className={cn('min-w-0 flex-1 text-left', !puedeSumar && 'cursor-not-allowed')}>
        <span className={cn('line-clamp-1 block text-sm text-dark', activa ? 'font-semibold' : 'font-medium')}>{nombre}</span>
        <span className={cn('tabular block text-xs font-normal', sinStock ? 'text-gold-ink' : 'text-muted')}>{detalle}</span>
      </button>
      <div className="flex flex-none items-center gap-1">
        {activa ? (
          <button type="button" tabIndex={-1} aria-label={`Quitar uno de ${nombre}`}
            onClick={() => onCambiar(Math.max(0, cantidad - 1))} className={BTN}><Minus size={12} aria-hidden /></button>
        ) : null}
        <input key="cantidad" ref={inputRef} id={id} type="text" inputMode="numeric" autoComplete="off"
          disabled={sinStock && !activa} value={String(cantidad)} aria-label={`Cantidad de ${nombre}`}
          onFocus={(e) => e.target.select()} onKeyDown={(e) => tecladoNumero(e, cantidad, maximo, onCambiar)}
          onChange={(e) => cambiarTexto(e.target.value)}
          className={cn(
            'tabular h-8 w-11 rounded-[8px] text-center outline-none ring-1 ring-line focus:ring-2 focus:ring-fuerte disabled:cursor-not-allowed',
            activa ? 'bg-light text-base lg:text-sm font-semibold text-dark' : 'bg-surface text-base lg:text-xs font-medium text-muted focus:bg-light focus:text-dark',
          )} />
        {activa ? (
          <button type="button" tabIndex={-1} aria-label={`Sumar uno de ${nombre}`} disabled={!puedeSumar}
            onClick={() => onCambiar(cantidad + 1)} className={BTN}><Plus size={12} aria-hidden /></button>
        ) : null}
      </div>
    </li>
  );
}
