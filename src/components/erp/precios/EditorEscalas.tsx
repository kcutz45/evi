/**
 * EditorEscalas.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Editar los precios de una presentación en una lista:
 *            "desde 1 a Q2.50", "desde 12 a Q2.25"… con el ahorro que
 *            ve el cliente y avisos de errores de dedo.
 *
 * POR QUÉ EXISTE: Fase 2b (escalas y mayorista). Se abre en la misma
 *            tarjeta de la presentación, sin cambiar de pantalla.
 *
 * DEPENDE DE: hooks/useEditorEscalas.ts, lib/precios.ts
 * USADO EN:   components/erp/precios/TarjetaPrecios.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Loader2, Plus, Trash2, TriangleAlert } from 'lucide-react';
import { Input } from '@/components/ui/Input';
import { useEditorEscalas } from '@/hooks/useEditorEscalas';
import { leerMonto } from '@/lib/formatCurrency';
import { aEscalas, ahorroPorcentaje, escalasSinRebaja } from '@/lib/precios';
import type { Escala } from '@/types/precios';
import { CRECE } from '../movimiento';

interface EditorEscalasProps {
  presentacion: string;
  inicial: Escala[];
  principal: boolean;
  onGuardar: (clave: string, escalas: Escala[]) => Promise<void>;
  onCerrar: () => void;
}

function Avisos({ escalas, presentacion }: { escalas: Escala[]; presentacion: string }) {
  const sinRebaja = escalasSinRebaja(escalas);
  if (sinRebaja.length === 0) return null;
  return (
    <p className="flex items-start gap-2 rounded-tile bg-gold-soft p-3 text-xs font-medium text-gold-ink">
      <TriangleAlert size={16} className="mt-px flex-none" aria-hidden />
      Desde {sinRebaja.join(', ')} {presentacion.toLowerCase()} no baja el precio. ¿Seguro?
    </p>
  );
}

type Editor = ReturnType<typeof useEditorEscalas>;

function Filas({ e }: { e: Editor }) {
  const base = leerMonto(e.filas.find((f) => f.minimo.trim() === '1')?.precio ?? '') ?? undefined;
  if (e.filas.length === 0) {
    return <p className="text-sm font-medium text-muted">Sin precios en esta lista: se cobra el de la lista principal.</p>;
  }
  return e.filas.map((f) => {
    const ahorro = ahorroPorcentaje(base, leerMonto(f.precio) ?? Infinity);
    return (
      <div key={f.clave} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
        <Input label="Desde (cantidad)" inputMode="decimal" value={f.minimo} error={e.errores[`${f.clave}_minimo`]}
          onChange={(ev) => e.cambiar(f.clave, 'minimo', ev.target.value)} />
        <Input label="Precio c/u" inputMode="decimal" placeholder="0.00" value={f.precio}
          error={e.errores[`${f.clave}_precio`]} hint={ahorro ? `${ahorro}% menos` : undefined}
          onChange={(ev) => e.cambiar(f.clave, 'precio', ev.target.value)} />
        <button type="button" onClick={() => e.quitar(f.clave)} aria-label="Quitar esta escala"
          className="mt-7 grid h-12 w-12 place-items-center rounded-tile text-muted hover:bg-surface hover:text-dark">
          <Trash2 size={18} aria-hidden />
        </button>
      </div>
    );
  });
}

export function EditorEscalas({ presentacion, inicial, principal, onGuardar, onCerrar }: EditorEscalasProps) {
  const e = useEditorEscalas(inicial, principal, onGuardar);
  const guardar = async () => {
    if (await e.guardar()) onCerrar();
  };

  return (
    <div className={`flex flex-col gap-3 rounded-tile bg-light p-3 md:p-4 ${CRECE}`}>
      <Filas e={e} />
      <Avisos escalas={aEscalas(e.filas)} presentacion={presentacion} />
      {e.errores.general && <p className="text-xs font-medium text-gold-dark">{e.errores.general}</p>}
      {e.errorServidor && <p role="alert" className="rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink">{e.errorServidor}</p>}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <button type="button" onClick={e.agregar} disabled={e.lleno}
          className="inline-flex h-11 items-center lg:h-10 gap-1.5 rounded-tile px-3 text-sm font-semibold text-primary hover:bg-surface disabled:opacity-40">
          <Plus size={16} aria-hidden /> Agregar escala
        </button>
        <div className="flex gap-2">
          <button type="button" onClick={onCerrar} className="h-10 rounded-tile px-4 text-sm font-semibold text-muted hover:bg-surface">
            Cancelar
          </button>
          <button type="button" onClick={() => void guardar()} disabled={e.enviando}
            className="inline-flex h-11 items-center lg:h-10 gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft disabled:opacity-60">
            {e.enviando && <Loader2 size={16} className="animate-spin" aria-hidden />} Guardar
          </button>
        </div>
      </div>
    </div>
  );
}
