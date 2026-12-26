/**
 * PasoPresentacion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Selector de presentaciones con soporte dual: teclado en PC
 *            (teclas 1–9, flechas ←/→ y Enter para pasar a la cantidad o
 *            a los sabores; sin ↑/↓) y botones amplios ≥44px
 *            para pantallas táctiles POS.
 *
 * POR QUÉ EXISTE: Si cada presentación fuera una parada de Tab distinta,
 *            el cajero tendría que dar 3 o 4 Tab para llegar a Cantidad.
 *            Con roving tabIndex + teclas numéricas el paso toma 1 tecla.
 *
 * DEPENDE DE: lib/cn.ts, lib/formatCurrency.ts, lib/lineasMadre.ts
 * USADO EN:   components/erp/vender/HojaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { useEffect, useRef, type KeyboardEvent } from 'react';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { tieneMouse } from '@/lib/dispositivo';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe } from '@/lib/lineasMadre';
import type { Presentacion, ProductoMadre } from '@/lib/madreSchemas';

interface PasoPresentacionProps {
  producto: ProductoMadre;
  marcada: string;
  autoEnfocar?: boolean;
  onMarcar: (id: string) => void;
  /** Enter sobre una presentación: la elige y pasa al paso siguiente (cantidad o sabores). */
  onSiguiente?: () => void;
}

function idPorTecla(e: KeyboardEvent, lista: Presentacion[], indice: number): string | null {
  // Solo ← → y los números: ↑ ↓ confundían con la cantidad (pedido del cliente, 17-dic-2026).
  if (e.key === 'ArrowRight') return lista[(indice + 1) % lista.length]?.id ?? null;
  if (e.key === 'ArrowLeft') return lista[(indice - 1 + lista.length) % lista.length]?.id ?? null;
  const n = Number(e.key);
  if (Number.isInteger(n) && n >= 1 && n <= lista.length) return lista[n - 1]?.id ?? null;
  return null;
}

function BotonPres({ producto, pres, idx, activa, asignarRef, onClick, onKeyDown }: {
  producto: ProductoMadre; pres: Presentacion; idx: number; activa: boolean;
  asignarRef: (el: HTMLButtonElement | null) => void; onClick: () => void; onKeyDown: (e: KeyboardEvent) => void;
}) {
  const precio = precioDe(producto, pres, null, 1);
  return (
    <button ref={asignarRef} type="button" role="radio" aria-checked={activa}
      onClick={onClick} onKeyDown={onKeyDown}
      className={cn(
        'inline-flex min-h-[44px] items-center gap-2 rounded-tile px-3.5 text-sm ring-1 md:min-h-[52px] md:px-4 md:text-base transition-colors outline-none focus-visible:ring-2 focus-visible:ring-fuerte focus-visible:ring-offset-2 focus-visible:ring-offset-surface',
        activa ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-dark ring-line hover:bg-track',
      )}>
      <kbd className={cn('hidden size-5 place-items-center rounded text-xs font-medium lg:inline-grid',
        activa ? 'bg-fuerte-ink/15 text-fuerte-ink' : 'bg-track text-muted')}>{idx + 1}</kbd>
      <span className="font-medium">{nombrePresentable(pres.nombre)}</span>
      <span className="tabular text-xs font-semibold opacity-80">
        {precio === null ? 'Sin precio' : formatCurrency(precio)}{pres.factor > 1 ? ` · ${pres.factor} u` : ''}
      </span>
    </button>
  );
}

export function PasoPresentacion({ producto, marcada, autoEnfocar = false, onMarcar, onSiguiente }: PasoPresentacionProps) {
  const botones = useRef<Record<string, HTMLButtonElement | null>>({});
  const lista = [...producto.presentaciones].sort((a, b) => a.factor - b.factor);

  useEffect(() => {
    if (autoEnfocar && tieneMouse()) botones.current[marcada]?.focus({ preventScroll: true });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const alTeclear = (e: KeyboardEvent, idx: number) => {
    const actual = lista[idx];
    if (e.key === 'Enter' && actual) {
      e.preventDefault();
      onMarcar(actual.id);
      onSiguiente?.();
      return;
    }
    const id = idPorTecla(e, lista, idx);
    if (!id) return;
    e.preventDefault();
    onMarcar(id);
    window.setTimeout(() => botones.current[id]?.focus({ preventScroll: true }));
  };

  return (
    <section className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium text-muted">1. Seleccione la presentación</p>
        <span className="hidden text-xs text-muted-soft lg:inline">← → o 1–{lista.length} cambia · Enter pasa a la cantidad</span>
      </div>
      <div role="radiogroup" aria-label="Presentación" className="flex flex-wrap gap-2">
        {lista.map((x, idx) => (
          <BotonPres key={x.id} producto={producto} pres={x} idx={idx} activa={x.id === marcada}
            asignarRef={(el) => { botones.current[x.id] = el; }} onClick={() => onMarcar(x.id)} onKeyDown={(e) => alTeclear(e, idx)} />
        ))}
      </div>
    </section>
  );
}
