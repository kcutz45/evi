/**
 * NavFicha.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Secciones de una ficha, cada una con su ícono: pestañas a todo el
 *            ancho (cliente, proveedor) o, en PC, menú vertical (producto). En teléfono,
 *            una fila compacta, siempre con su nombre.
 *
 * POR QUÉ EXISTE: El dueño (27-dic-2026) no lograba ubicarse con pestañas de
 *            solo texto. Producto y cliente se recorren igual.
 *
 * DEPENDE DE: hooks/useFocoConFlechas.ts, ficha/Pestanas.tsx (identificadores)
 * USADO EN:   productos/ficha/PestanasFicha.tsx, clientes/PantallaCuentaCliente.tsx
 * ---------------------------------------------------------------
 */
'use client';

import type { LucideIcon } from 'lucide-react';
import { useFocoConFlechas } from '@/hooks/useFocoConFlechas';
import { cn } from '@/lib/cn';
import { ID_PANEL_FICHA, idTabFicha } from './Pestanas';

export interface SeccionFicha<T extends string> { valor: T; texto: string; corto: string; Icon: LucideIcon }

interface NavFichaProps<T extends string> {
  // «Secciones del cliente», para el lector de pantalla.
  etiqueta: string;
  secciones: SeccionFicha<T>[];
  activa: T;
  onElegir: (p: T) => void;
  // Producto: en PC, menú vertical a la izquierda.
  lateral?: boolean;
}

const BOTON = 'flex min-h-12 flex-auto flex-col items-center justify-center gap-0.5 px-1 text-xs transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-primary sm:min-h-11 sm:flex-row sm:gap-2 sm:px-4 sm:text-sm';
// Pestañas: la elegida se une al contenido con su línea azul.
const PESTANA = { caja: 'border-b border-line', boton: '-mb-px flex-1 border-b-2 lg:min-h-12', si: 'rounded-t-tile border-primary bg-primary-soft', no: 'border-transparent' };
const MENU = { caja: 'rounded-sheet bg-surface p-1 shadow-card ring-1 ring-line lg:flex-col lg:gap-0.5 lg:p-2', boton: 'rounded-tile lg:min-h-10 lg:justify-start lg:gap-3 lg:px-3', si: 'bg-primary-soft', no: '' };

export function NavFicha<T extends string>({ etiqueta, secciones, activa, onElegir, lateral = false }: NavFichaProps<T>) {
  const ref = useFocoConFlechas<HTMLDivElement>({ clave: secciones.length });
  const e = lateral ? MENU : PESTANA;
  return (
    <div ref={ref} role="tablist" aria-label={etiqueta} className={cn('sin-barra flex w-full overflow-x-auto', e.caja)}>
      {secciones.map(({ valor: p, texto, corto, Icon }) => {
        const elegida = p === activa;
        return (
          <button key={p} id={idTabFicha(p)} type="button" role="tab" aria-selected={elegida} aria-controls={ID_PANEL_FICHA} aria-label={texto}
            tabIndex={elegida ? 0 : -1} onClick={() => onElegir(p)}
            className={cn(BOTON, e.boton, elegida ? cn('font-semibold text-primary dark:text-dark', e.si) : cn('font-medium text-muted hover:bg-track hover:text-dark', e.no))}>
            <Icon size={18} strokeWidth={elegida ? 2.1 : 1.75} className="flex-none" aria-hidden />
            <span className="whitespace-nowrap lg:hidden">{corto}</span>
            <span className="hidden whitespace-nowrap lg:inline">{texto}</span>
          </button>
        );
      })}
    </div>
  );
}
