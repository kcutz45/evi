/**
 * BuscadorVenta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El campo de arriba del punto de venta: ahí «escribe» el
 *            lector de código, o se busca por nombre, marca o sabor. La
 *            lista muestra un renglón por producto madre y permite bajar
 *            el selector con ↓ o Tab, confirmar con Enter o tocar directo.
 *
 * POR QUÉ EXISTE: Vender rápido = no soltar el teclado ni el lector.
 *            Tanto Tab como ↓ bajan el foco visible al primer resultado
 *            (sin saltar a Promos ni atorarse en botones intermedios).
 *
 * DEPENDE DE: lib/lineasMadre.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight, Loader2, ScanBarcode } from 'lucide-react';
import { forwardRef, useEffect, useRef, useState, type KeyboardEvent, type MutableRefObject } from 'react';
import { usePlaceholderVenta } from '@/hooks/usePlaceholderVenta';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { existenciaTotal, precioDe } from '@/lib/lineasMadre';
import type { BusquedaMadre, Presentacion, ProductoMadre } from '@/lib/madreSchemas';

interface BuscadorVentaProps {
  texto: string;
  cantidad: number;
  resultado: BusquedaMadre | null;
  buscando: boolean;
  error: string | null;
  onTexto: (t: string) => void;
  onEnter: () => void;
  onElegir: (p: ProductoMadre) => void;
  onElegirPresentacion: (p: ProductoMadre, presentacionId: string) => void;
  onLimpiar: () => void;
}

function BotonPres({ p, pres, cantidad, hay, onElegir }: {
  p: ProductoMadre; pres: Presentacion; cantidad: number; hay: number; onElegir: () => void;
}) {
  const precio = precioDe(p, pres, null, cantidad);
  const directo = p.variantes.length === 1;
  const sinStock = hay < pres.factor;
  const prefijo = directo ? (cantidad > 1 ? `+${cantidad} ` : '+ ') : '';
  return (
    <button type="button" tabIndex={-1} disabled={sinStock} onMouseDown={(e) => e.preventDefault()} onClick={onElegir}
      className={cn(
        'inline-flex h-11 items-center lg:h-10 gap-1.5 rounded-tile bg-surface px-3 text-xs ring-1 ring-line transition-colors',
        sinStock ? 'cursor-not-allowed opacity-45' : 'hover:bg-fuerte hover:text-fuerte-ink hover:ring-fuerte',
      )}>
      <span className="font-medium">{prefijo}{nombrePresentable(pres.nombre)}</span>
      <span className="tabular font-semibold opacity-80">{precio === null ? 'Sin precio' : formatCurrency(precio)}</span>
    </button>
  );
}

function precioReferencia(p: ProductoMadre, cantidad: number): number | null {
  const precios = p.presentaciones
    .map((pres) => precioDe(p, pres, null, cantidad))
    .filter((x): x is number => x !== null);
  return precios.length > 0 ? Math.min(...precios) : null;
}

function Resultado({ p, cantidad, activo, asignarRef, onFoco, onTecla, onElegir, onElegirPres }: {
  p: ProductoMadre; cantidad: number; activo: boolean;
  asignarRef: (el: HTMLButtonElement | null) => void;
  onFoco: () => void; onTecla: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onElegir: () => void; onElegirPres: (id: string) => void;
}) {
  const hay = existenciaTotal(p);
  const sabores = p.variantes.length > 1 ? `${p.variantes.length} sabores · ` : '';
  const precio = precioReferencia(p, cantidad);
  const etiquetaPrecio = precio === null ? 'Sin precio' : p.presentaciones.length > 1 ? `Desde ${formatCurrency(precio)}` : formatCurrency(precio);
  return (
    <li className={cn(
      'flex flex-col gap-2 rounded-tile px-3 py-1.5 transition-colors xl:flex-row xl:items-center xl:justify-between md:py-2.5',
      activo ? 'bg-track ring-2 ring-fuerte' : 'hover:bg-light',
    )}>
      <button ref={asignarRef} type="button" onFocus={onFoco} onKeyDown={onTecla} onClick={onElegir}
        className="flex min-h-11 w-full min-w-[10rem] flex-1 items-center justify-between gap-3 rounded-tile text-left outline-none">
        <span className="min-w-0 flex-1">
          <span className="block truncate text-sm font-semibold text-dark">{p.nombre}</span>
          <span className={cn('tabular block truncate text-xs font-normal', hay > 0 ? 'text-muted' : 'text-gold-ink')}>
            {sabores}{hay > 0 ? `${hay.toLocaleString('en-US')} u disponibles` : 'Sin existencia'}
          </span>
        </span>
        <span className="flex shrink-0 items-center gap-1.5 md:hidden">
          <span className={cn('tabular text-xs font-semibold', precio === null ? 'text-gold-ink' : 'text-dark')}>
            {etiquetaPrecio}
          </span>
          <ChevronRight size={16} className="text-muted" aria-hidden />
        </span>
      </button>
      <div className="hidden flex-none flex-wrap gap-1.5 md:flex">
        {p.presentaciones.map((pres) => (
          <BotonPres key={pres.id} p={p} pres={pres} cantidad={cantidad} hay={hay} onElegir={() => onElegirPres(pres.id)} />
        ))}
      </div>
    </li>
  );
}

function ListaResultados({ lista, cantidad, activo, itemsRef, onFoco, onTeclaItem, onElegir, onElegirPres }: {
  lista: ProductoMadre[]; cantidad: number; activo: number;
  itemsRef: MutableRefObject<(HTMLButtonElement | null)[]>;
  onFoco: (i: number) => void; onTeclaItem: (e: KeyboardEvent<HTMLButtonElement>, i: number) => void;
  onElegir: (p: ProductoMadre) => void; onElegirPres: (p: ProductoMadre, id: string) => void;
}) {
  if (lista.length === 0) return null;
  return (
    <ul id="resultados-venta" role="listbox" aria-label="Resultados"
      className="absolute inset-x-0 top-full z-20 mt-2 flex max-h-[60dvh] flex-col gap-1 overflow-y-auto rounded-card bg-surface p-2 shadow-float ring-1 ring-line">
      {lista.map((p, i) => (
        <Resultado key={p.productoId} p={p} cantidad={cantidad} activo={i === activo}
          asignarRef={(el) => { itemsRef.current[i] = el; }} onFoco={() => onFoco(i)}
          onTecla={(e) => onTeclaItem(e, i)} onElegir={() => onElegir(p)} onElegirPres={(id) => onElegirPres(p, id)} />
      ))}
    </ul>
  );
}

function useNavegacionLista(lista: ProductoMadre[], props: BuscadorVentaProps, campoLocal: MutableRefObject<HTMLInputElement | null>) {
  const [activo, setActivo] = useState(-1);
  const itemsRef = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => setActivo(-1), [props.resultado]);

  const enfocarItem = (i: number) => { setActivo(i); itemsRef.current[i]?.focus(); };

  const teclasCampo = (e: KeyboardEvent<HTMLInputElement>) => {
    if ((e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey)) && lista.length > 0) {
      e.preventDefault();
      enfocarItem(0);
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const elegido = lista[activo];
      if (elegido) props.onElegir(elegido); else props.onEnter();
    } else if (e.key === 'Escape' && props.texto) {
      e.stopPropagation();
      props.onLimpiar();
    }
  };

  const teclasItem = (e: KeyboardEvent<HTMLButtonElement>, i: number) => {
    if (e.key === 'ArrowDown' && i + 1 < lista.length) { e.preventDefault(); enfocarItem(i + 1); }
    else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (i > 0) enfocarItem(i - 1); else { setActivo(-1); campoLocal.current?.focus(); }
    } else if (e.key === 'Escape') { e.stopPropagation(); props.onLimpiar(); campoLocal.current?.focus(); }
  };

  return { activo, setActivo, itemsRef, teclasCampo, teclasItem };
}

// Antes no salía nada y parecía trabado.
function NoSeEncontro({ texto }: { texto: string }) {
  return (
    <div role="status" className="absolute inset-x-0 top-full z-20 mt-2 rounded-card bg-surface px-4 py-3 shadow-float ring-1 ring-line">
      <p className="text-sm font-semibold text-dark">No se encontró «{texto.trim()}»</p>
      <p className="text-sm text-muted">Pruebe con otra palabra o menos letras.</p>
    </div>
  );
}

export const BuscadorVenta = forwardRef<HTMLInputElement, BuscadorVentaProps>(function BuscadorVenta(props, ref) {
  const placeholder = usePlaceholderVenta();
  const lista = props.resultado?.codigo ? [] : props.resultado?.productos ?? [];
  const nada = props.resultado !== null && !props.resultado.codigo && !props.resultado.noVendible && lista.length === 0 && !props.buscando && !props.error && props.texto.trim() !== '';
  const campoLocal = useRef<HTMLInputElement | null>(null);
  const nav = useNavegacionLista(lista, props, campoLocal);

  const asignarCampo = (el: HTMLInputElement | null) => {
    campoLocal.current = el;
    if (typeof ref === 'function') ref(el);
    else if (ref) ref.current = el;
  };

  return (
    <div>
      <label className="flex h-[52px] items-center gap-1.5 rounded-sheet bg-surface px-2.5 shadow-card ring-1 ring-fuerte/25 transition-shadow hover:ring-fuerte/45 focus-within:ring-2 focus-within:ring-fuerte sm:gap-2 sm:px-3 xl:gap-3 xl:px-4">
        <ScanBarcode size={20} strokeWidth={1.85} className="flex-none text-dark/75" aria-hidden />
        {props.cantidad > 1 && (
          <span className="tabular flex-none rounded-full bg-fuerte px-2 py-0.5 text-xs font-medium text-fuerte-ink">×{props.cantidad}</span>
        )}
        <input ref={asignarCampo} value={props.texto} onChange={(e) => props.onTexto(e.target.value)}
          onFocus={() => nav.setActivo(-1)} onKeyDown={nav.teclasCampo}
          aria-label="Código o nombre del producto" placeholder={placeholder} autoComplete="off"
          role="combobox" aria-expanded={lista.length > 0} aria-controls="resultados-venta"
          className="min-w-0 flex-1 self-stretch bg-transparent text-base lg:text-sm font-normal text-dark outline-none placeholder:text-muted xl:text-base" />
        {props.buscando && <Loader2 size={17} className="animate-spin text-muted" aria-hidden />}
      </label>
      {props.error && <p role="alert" className="mt-2 rounded-tile bg-gold-soft px-3.5 py-2 text-sm font-medium text-gold-ink ring-1 ring-gold-dark/20">{props.error}</p>}
      {nada && <NoSeEncontro texto={props.texto} />}
      <ListaResultados lista={lista} cantidad={props.cantidad} activo={nav.activo} itemsRef={nav.itemsRef}
        onFoco={nav.setActivo} onTeclaItem={nav.teclasItem} onElegir={props.onElegir} onElegirPres={props.onElegirPresentacion} />
    </div>
  );
});
