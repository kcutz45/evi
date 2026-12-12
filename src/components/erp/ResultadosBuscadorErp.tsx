/**
 * ResultadosBuscadorErp.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La lista de resultados del buscador global, agrupada por
 *            tipo (Crear, Ir a, Productos, Clientes, Proveedores), con
 *            el resultado elegido con las flechas marcado.
 *
 * POR QUÉ EXISTE: Separa cómo se pinta la lista de la ventana que
 *            maneja el texto, los filtros y el teclado (BuscadorErp).
 *
 * DEPENDE DE: lib/buscadorErp.ts
 * USADO EN:   components/erp/BuscadorErp.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowRight, Boxes, Plus, Truck, User, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/cn';
import { NOMBRE_TIPO, type ResultadoBusqueda, type TipoResultado } from '@/lib/buscadorErp';

const ICONO: Record<TipoResultado, LucideIcon> = {
  accion: Plus, pantalla: ArrowRight, producto: Boxes, cliente: User, proveedor: Truck,
};

export const idResultado = (r: ResultadoBusqueda) => `buscador-${r.id}`;

interface ResultadosProps {
  idLista: string;
  resultados: ResultadoBusqueda[];
  elegido: number;
  onElegir: (indice: number) => void;
  onIr: (r: ResultadoBusqueda) => void;
}

export function ResultadosBuscadorErp({ idLista, resultados, elegido, onElegir, onIr }: ResultadosProps) {
  return (
    <ul id={idLista} role="listbox" aria-label="Resultados" className="flex flex-col">
      {resultados.map((r, i) => {
        const Icon = ICONO[r.tipo];
        const nuevoGrupo = i === 0 || resultados[i - 1]?.tipo !== r.tipo;
        const activo = i === elegido;
        return (
          <li key={r.id} role="presentation">
            {nuevoGrupo && (
              <p role="presentation" className="px-3 pb-1 pt-3 text-xs font-medium uppercase tracking-wide text-muted">{NOMBRE_TIPO[r.tipo]}</p>
            )}
            <button type="button" id={idResultado(r)} role="option" aria-selected={activo} tabIndex={-1}
              onMouseMove={() => onElegir(i)} onClick={() => onIr(r)}
              className={cn('flex min-h-11 w-full items-center gap-3 rounded-tile px-3 py-2 text-left transition-colors', activo ? 'bg-light' : 'hover:bg-light')}>
              <span className="grid h-8 w-8 flex-none place-items-center rounded-tile bg-surface text-muted ring-1 ring-line">
                <Icon size={15} aria-hidden />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-sm font-medium text-dark">{r.titulo}</span>
                <span className="block truncate text-xs text-muted">{r.detalle}</span>
              </span>
              {activo && <kbd className="hidden rounded bg-surface px-1.5 py-0.5 text-xs text-muted ring-1 ring-line lg:inline">Enter</kbd>}
            </button>
          </li>
        );
      })}
    </ul>
  );
}
