/**
 * HojaVenderCombo.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Ventana emergente amplia para armar un combo con la misma
 *            ergonomía del punto de venta: cantidad de combos, pestañas
 *            automáticas (1. Pagadas → salta a 2. Regalo), buscador amplio
 *            de sabores, tarjetas estables para Tab/Enter y bandeja viva.
 *
 * POR QUÉ EXISTE: Armar combos con varios sabores debe sentirse igual de
 *            rápido y claro que agregar productos sueltos, con buscador
 *            visible en modo oscuro y vista viva de lo ya seleccionado.
 *
 * DEPENDE DE: Hoja, Button, TarjetaSabor, BuscadorSabores, BandejaCombo
 * USADO EN:   components/erp/vender/PantallaVender.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Check, Minus, Plus } from 'lucide-react';
import { useRef, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { cn } from '@/lib/cn';
import { queEs, type Combo, type RolCombo } from '@/lib/comboSchemas';
import { formatCurrency } from '@/lib/formatCurrency';
import { precioDe } from '@/lib/lineasMadre';
import type { ProductoMadre } from '@/lib/madreSchemas';
import { faltanEnCombo, renglonesCombo, type PedidoCombo, type RenglonCombo } from '@/lib/ticketCombo';
import { BandejaCombo } from './BandejaCombo';
import { BuscadorSabores } from './BuscadorSabores';
import { TarjetaSabor } from './TarjetaSabor';

interface HojaVenderComboProps {
  combo: Combo;
  productos: ProductoMadre[];
  maxVeces: number | null;
  disponible: (p: ProductoMadre, varianteId: string) => number;
  onAgregar: (pedidos: PedidoCombo[], veces: number) => string | null;
  onCerrar: () => void;
}

const normal = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const STEP = 'grid size-8 place-items-center rounded-tile bg-light text-dark ring-1 ring-line transition-colors hover:bg-track disabled:opacity-35';

const aPedidos = (renglones: RenglonCombo[], cant: Record<string, number>): PedidoCombo[] =>
  renglones.flatMap((r) => {
    const cantidad = cant[r.clave] ?? 0;
    return cantidad > 0 ? [{ productoId: r.producto.productoId, varianteId: r.varianteId, presentacionId: r.presentacion.id, cantidad, rol: r.rol }] : [];
  });

function estimarTotalCombo(combo: Combo, renglones: RenglonCombo[], cant: Record<string, number>, veces: number): number | null {
  if (combo.modo === 'precio') return combo.precio !== null ? Number((combo.precio * veces).toFixed(2)) : null;
  const porPres = new Map<string, { r: RenglonCombo; qty: number }>();
  for (const r of renglones) {
    if (r.rol !== 'paga') continue;
    const n = cant[r.clave] ?? 0;
    if (n <= 0) continue;
    const clave = `${r.presentacion.id}:${r.presentacion.surtida ? '' : r.varianteId}`;
    const prev = porPres.get(clave);
    porPres.set(clave, { r, qty: (prev?.qty ?? 0) + n });
  }
  let suma = 0;
  for (const { r, qty } of porPres.values()) {
    const p = precioDe(r.producto, r.presentacion, r.presentacion.surtida ? null : r.varianteId, qty);
    if (p === null) return null;
    suma += p * qty;
  }
  return Number(suma.toFixed(2));
}

function llenarUnicos(combo: Combo, renglones: RenglonCombo[], veces: number, base: Record<string, number> = {}): Record<string, number> {
  const next = { ...base };
  const paga = renglones.filter((r) => r.rol === 'paga');
  const regalo = renglones.filter((r) => r.rol === 'regalo');
  if (paga.length === 1 && paga[0]) next[paga[0].clave] = combo.paga * veces;
  if (combo.modo === 'regalo' && regalo.length === 1 && regalo[0]) next[regalo[0].clave] = combo.regalo * veces;
  return next;
}

function BarraPasos({ combo, veces, maxVeces, falta, paso, onVeces, onPaso }: {
  combo: Combo; veces: number; maxVeces: number | null; falta: Record<RolCombo, number>; paso: RolCombo;
  onVeces: (n: number) => void; onPaso: (r: RolCombo) => void;
}) {
  const pagaMeta = combo.paga * veces;
  const regMeta = combo.regalo * veces;
  const tab = (r: RolCombo, texto: string, ok: boolean) => (
    <button type="button" role="tab" aria-selected={paso === r} onClick={() => onPaso(r)}
      className={cn('inline-flex min-h-[40px] items-center gap-1.5 rounded-tile px-3.5 text-xs font-medium ring-1 transition-colors',
        paso === r ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-light text-muted ring-line hover:text-dark')}>
      {ok && <Check size={13} className="text-mint-dark" aria-hidden />}
      <span className="tabular">{texto}</span>
    </button>
  );
  return (
    <div className="flex flex-wrap items-center justify-between gap-2.5">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1.5 rounded-tile bg-light px-2.5 py-1 ring-1 ring-line">
          <span className="text-xs font-medium text-muted">Combos</span>
          <button type="button" tabIndex={-1} className={STEP} aria-label="Uno menos" disabled={veces <= 1} onClick={() => onVeces(veces - 1)}><Minus size={13} aria-hidden /></button>
          <span className="tabular w-5 text-center text-sm font-semibold text-dark" aria-live="polite">{veces}</span>
          <button type="button" tabIndex={-1} className={STEP} aria-label="Uno más" disabled={maxVeces !== null && veces >= maxVeces} onClick={() => onVeces(veces + 1)}><Plus size={13} aria-hidden /></button>
        </div>
        <div role="tablist" className="flex flex-wrap gap-1.5">
          {tab('paga', `1. Pagadas (${pagaMeta - falta.paga}/${pagaMeta})`, falta.paga === 0)}
          {combo.modo === 'regalo' && tab('regalo', `2. Regalo (${regMeta - falta.regalo}/${regMeta})`, falta.regalo === 0)}
        </div>
      </div>
      <span className="hidden text-xs text-muted-soft lg:inline">Tab recorre sabores · Enter agrega al completar</span>
    </div>
  );
}

function GrillaCombo({ visibles, cant, faltaPaso, disponible, primerInput, onCambiar }: {
  visibles: RenglonCombo[]; cant: Record<string, number>; faltaPaso: number;
  disponible: (p: ProductoMadre, varianteId: string) => number;
  primerInput: (el: HTMLInputElement | null) => void; onCambiar: (r: RenglonCombo, n: number) => void;
}) {
  if (visibles.length === 0) return <p className="py-4 text-center text-xs text-muted">Ningún sabor coincide con su búsqueda.</p>;
  return (
    <ul className="grid grid-cols-2 gap-2 p-0.5 sm:grid-cols-3 lg:grid-cols-4">
      {visibles.map((r, idx) => {
        const actual = cant[r.clave] ?? 0;
        const libre = Math.floor(disponible(r.producto, r.varianteId) / r.presentacion.factor);
        const tope = Math.min(libre, actual + Math.max(0, faltaPaso));
        return (
          <TarjetaSabor key={r.clave} id={`combo-${r.clave}`} nombre={r.nombre}
            detalle={libre > 0 ? `Hay ${libre.toLocaleString('en-US')}` : 'Sin existencia'}
            cantidad={actual} maximo={tope} sinStock={libre <= 0}
            inputRef={idx === 0 ? primerInput : undefined} onCambiar={(n) => onCambiar(r, n)} />
        );
      })}
    </ul>
  );
}

function PieCombo({ completo, faltaPaso, paso, maxVeces, estimado, onCerrar }: {
  completo: boolean; faltaPaso: number; paso: RolCombo; maxVeces: number | null; estimado: number | null; onCerrar: () => void;
}) {
  const texto = completo ? 'Combo completo · Enter agrega al ticket' : faltaPaso > 0 ? `Faltan ${faltaPaso} en ${paso === 'paga' ? 'pagadas' : 'regalo'}` : `Sobran ${-faltaPaso}`;
  const precioTexto = estimado !== null && estimado > 0 ? ` · ${formatCurrency(estimado)}` : '';
  return (
    <div className="sticky -bottom-6 -mx-5 -mb-6 mt-1 flex flex-wrap items-center justify-between gap-3 border-t border-line bg-surface/95 px-5 py-3.5 backdrop-blur md:-mx-6 md:px-6">
      <div className="flex flex-wrap items-center gap-2 text-xs">
        <span className={cn('font-medium', completo ? 'text-mint-dark' : 'text-gold-ink')}>{texto}</span>
        {estimado !== null && estimado > 0 && <span className="tabular font-semibold text-dark">Estimado {formatCurrency(estimado)}</span>}
      </div>
      <div className="flex items-center gap-2">
        <Button variant="ghost" onClick={onCerrar}>Cancelar</Button>
        <Button type="submit" variant="primary" disabled={!completo || maxVeces === 0}>Agregar combo{precioTexto}</Button>
      </div>
    </div>
  );
}

const filtrarCombo = (renglones: RenglonCombo[], paso: RolCombo, filtro: string) => {
  const activos = renglones.filter((r) => r.rol === paso);
  const q = normal(filtro.trim());
  return { activos, visibles: q ? activos.filter((r) => normal(`${r.nombre} ${r.detalle}`).includes(q)) : activos };
};

export function HojaVenderCombo({ combo, productos, maxVeces, disponible, onAgregar, onCerrar }: HojaVenderComboProps) {
  const renglones = renglonesCombo(combo, productos);
  const [veces, setVeces] = useState(1);
  const [paso, setPaso] = useState<RolCombo>('paga');
  const [cant, setCant] = useState<Record<string, number>>(() => llenarUnicos(combo, renglones, 1));
  const [filtro, setFiltro] = useState('');
  const [error, setError] = useState<string | null>(null);
  const primerSabor = useRef<HTMLInputElement | null>(null);
  const pedidos = aPedidos(renglones, cant);
  const falta = faltanEnCombo(combo, veces, pedidos);
  const completo = falta.paga === 0 && falta.regalo === 0;
  const { activos, visibles } = filtrarCombo(renglones, paso, filtro);
  const cambiarCant = (r: RenglonCombo, n: number) => {
    setError(null);
    const next = { ...cant, [r.clave]: n };
    setCant(next);
    const f = faltanEnCombo(combo, veces, aPedidos(renglones, next));
    if (paso === 'paga' && f.paga === 0 && combo.modo === 'regalo' && f.regalo > 0) { setPaso('regalo'); setFiltro(''); }
  };
  const cambiarVeces = (n: number) => { setError(null); setVeces(n); setCant((x) => llenarUnicos(combo, renglones, n, x)); };
  const agregar = () => setError(completo ? onAgregar(pedidos, veces) : 'Complete el combo: revise cuántas faltan.');
  return (
    <Hoja amplia titulo={combo.nombre} subtitulo={queEs(combo)} onCerrar={onCerrar} onEnviar={agregar}>
      <BarraPasos combo={combo} veces={veces} maxVeces={maxVeces} falta={falta} paso={paso}
        onVeces={cambiarVeces} onPaso={(r) => { setPaso(r); setFiltro(''); }} />
      {activos.length > 4 && (
        <BuscadorSabores valor={filtro} etiqueta="Filtrar sabor en combo" hayResultados={visibles.length > 0}
          placeholder={`Busque un sabor para ${paso === 'paga' ? 'pagadas' : 'regalo'}…`}
          onCambiar={setFiltro} onEnterResultado={() => primerSabor.current?.focus()} />
      )}
      <GrillaCombo visibles={visibles} cant={cant} faltaPaso={falta[paso]} disponible={disponible}
        primerInput={(el) => { primerSabor.current = el; }} onCambiar={cambiarCant} />
      <BandejaCombo renglones={renglones} cant={cant} onQuitar={(c) => { setError(null); setCant((p) => ({ ...p, [c]: 0 })); }}
        onLimpiar={() => { setError(null); setCant(llenarUnicos(combo, renglones, veces)); setPaso('paga'); }} />
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-xs font-medium text-gold-ink ring-1 ring-gold-dark/20">{error}</p>}
      <PieCombo completo={completo} faltaPaso={falta[paso]} paso={paso} maxVeces={maxVeces}
        estimado={estimarTotalCombo(combo, renglones, cant, veces)} onCerrar={onCerrar} />
    </Hoja>
  );
}
