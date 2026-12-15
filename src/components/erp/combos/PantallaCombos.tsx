/**
 * PantallaCombos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: La pantalla /productos/combos: la lista de combos con su
 *            estado y cupo, y la hoja para crear o cambiar uno.
 *
 * POR QUÉ EXISTE: docs/ERP_PUNTO_VENTA_ESTUDIO.md §15. El dueño arma los
 *            combos aquí y salen en Vender cuando los activa. Solo pinta;
 *            todo llega de hooks/useCombos.ts.
 *
 * DEPENDE DE: TarjetaCombo.tsx, HojaEditarCombo.tsx, components/erp/EsqueletoLista.tsx
 * USADO EN:   app/(erp)/productos/combos/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { ArrowLeft, Gift, PackagePlus } from 'lucide-react';
import Link from 'next/link';
import { useState } from 'react';
import type { CombosHook } from '@/hooks/useCombos';
import type { Combo } from '@/lib/comboSchemas';
import { RUTA_PRODUCTOS } from '@/lib/routes';
import { EsqueletoLista } from '../EsqueletoLista';
import { HojaEditarCombo } from './HojaEditarCombo';
import { TarjetaCombo } from './TarjetaCombo';

function SinCombos({ onNuevo }: { onNuevo: () => void }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-card bg-surface px-6 py-12 text-center ring-1 ring-line">
      <span className="grid size-14 place-items-center rounded-card bg-primary-soft text-primary"><Gift size={28} aria-hidden /></span>
      <p className="text-lg font-semibold">Todavía no hay combos</p>
      <p className="max-w-md text-sm font-normal text-muted">
        Por ejemplo: «Combo Tortrix», pagá 6 docenas y llevá 1 de regalo; o «3 por Q25» para sacar lo que está por vencer.
      </p>
      <button type="button" onClick={onNuevo} className="inline-flex h-12 items-center gap-2 rounded-tile bg-primary px-5 font-semibold text-white hover:bg-primary-dark">
        <PackagePlus size={18} aria-hidden /> Crear el primero
      </button>
    </div>
  );
}

export function PantallaCombos({ c }: { c: CombosHook }) {
  // undefined = hoja cerrada; null = combo nuevo.
  const [editando, setEditando] = useState<Combo | null | undefined>(undefined);
  const { combos } = c;
  const cargando = combos.isLoading && combos.data.length === 0;
  return (
    <div className="flex flex-col gap-5">
      <header className="flex flex-col gap-2">
        <Link href={RUTA_PRODUCTOS} className="inline-flex min-h-11 w-fit items-center gap-1.5 text-sm font-medium text-muted hover:text-dark lg:min-h-0">
          <ArrowLeft size={16} aria-hidden /> Productos
        </Link>
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h1 className="text-2xl font-semibold tracking-tight">Combos</h1>
          <button type="button" onClick={() => setEditando(null)}
            className="inline-flex h-12 items-center gap-2 rounded-tile bg-fuerte px-4 text-sm font-semibold text-fuerte-ink hover:bg-fuerte-soft">
            <PackagePlus size={18} aria-hidden /> Nuevo combo
          </button>
        </div>
      </header>
      {cargando && <EsqueletoLista />}
      {!cargando && combos.data.length === 0 && <SinCombos onNuevo={() => setEditando(null)} />}
      <ul className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        {combos.data.map((x) => (
          <TarjetaCombo key={x.id} combo={x} enviando={c.enviando} onEditar={() => setEditando(x)}
            onEstado={(e) => void c.cambiarEstado(x.id, e)} onSumarRegalos={(n) => void c.sumarRegalos(x.id, n)} />
        ))}
      </ul>
      {editando !== undefined && (
        <HojaEditarCombo combo={editando} productos={c.productos.data} enviando={c.enviando}
          onGuardar={(nuevo) => c.guardar(editando?.id ?? null, nuevo)} onCerrar={() => setEditando(undefined)} />
      )}
    </div>
  );
}
