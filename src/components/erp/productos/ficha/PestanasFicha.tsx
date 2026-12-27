/**
 * PestanasFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Secciones de la ficha del producto, cada una con su ícono: en
 *            PC una barra lateral; en teléfono y tablet una fila, siempre
 *            con su nombre.
 *
 * POR QUÉ EXISTE: El dueño (27-dic-2026) no lograba ubicarse con pestañas de
 *            solo texto. Se ve igual que la barra flotante.
 *
 * DEPENDE DE: hooks/useFocoConFlechas.ts, components/erp/ficha/Pestanas.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeftRight, BadgeDollarSign, Barcode, BarChart3, ClipboardList, ShoppingCart, type LucideIcon } from 'lucide-react';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';
import { ID_PANEL_FICHA, idTabFicha } from '../../ficha/Pestanas';

export type PestanaFicha = 'resumen' | 'precios' | 'estadisticas' | 'compras' | 'movimientos' | 'variantes';

export const SECCION: Record<PestanaFicha, { texto: string; corto: string; Icon: LucideIcon }> = {
  resumen: { texto: 'Resumen', corto: 'Resumen', Icon: ClipboardList },
  precios: { texto: 'Precios', corto: 'Precios', Icon: BadgeDollarSign },
  estadisticas: { texto: 'Estadísticas', corto: 'Ventas', Icon: BarChart3 },
  compras: { texto: 'Historial de compras', corto: 'Compras', Icon: ShoppingCart },
  movimientos: { texto: 'Movimientos', corto: 'Historial', Icon: ArrowLeftRight },
  variantes: { texto: 'Variantes y códigos', corto: 'Códigos', Icon: Barcode },
};

interface PestanasFichaProps { pestanas: PestanaFicha[]; activa: PestanaFicha; onElegir: (p: PestanaFicha) => void }

export function PestanasFicha({ pestanas, activa, onElegir }: PestanasFichaProps) {
  const ref = useFocoConFlechas<HTMLDivElement>({ clave: pestanas.length });
  return (
    <div ref={ref} role="tablist" aria-label="Secciones del producto"
      className="sin-barra flex justify-between overflow-x-auto rounded-sheet bg-surface p-1 sm:gap-0.5 sm:p-1.5 shadow-card ring-1 ring-line sm:w-fit sm:justify-start lg:w-full lg:flex-col lg:gap-1 lg:rounded-sheet lg:p-2">
      {pestanas.map((p) => {
        const { texto, corto, Icon } = SECCION[p];
        const elegida = p === activa;
        return (
          <button key={p} id={idTabFicha(p)} type="button" role="tab" aria-selected={elegida} aria-controls={ID_PANEL_FICHA} aria-label={texto} title={texto}
            tabIndex={elegida ? 0 : -1} onClick={() => onElegir(p)}
            className={cn('flex min-h-12 flex-auto flex-col items-center justify-center gap-0.5 rounded-tile px-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary sm:min-h-11 sm:flex-none sm:flex-row sm:gap-2 sm:px-4 sm:text-sm lg:justify-start lg:gap-3 lg:rounded-tile lg:px-3',
              elegida ? 'bg-primary-soft font-semibold text-primary dark:text-dark' : 'font-medium text-muted hover:bg-track hover:text-dark')}>
            <Icon size={18} strokeWidth={elegida ? 2.1 : 1.75} aria-hidden />
            <span className="whitespace-nowrap lg:hidden">{corto}</span>
            <span className="hidden lg:inline">{texto}</span>
          </button>
        );
      })}
    </div>
  );
}
