/**
 * CamposPrecio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Lo que se llena según la forma de precio elegida: precio
 *            normal, rebajas por cantidad o precio de cada tipo de cliente.
 *
 * POR QUÉ EXISTE: Cada campo se lee como se dice en el mostrador («Al llevar
 *            30 o más, cada una a Q0.90») y muestra cuánto se gana.
 *
 * DEPENDE DE: hooks/usePreciosGuiados.ts, lib/preciosGuiados.ts, lib/margen.ts
 * USADO EN:   components/erp/precios/guiado/HojaPrecio.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { Input } from '@/components/ui/Input';
import type { PreciosGuiados } from '@/hooks/usePreciosGuiados';
import { formatCurrency, leerMonto } from '@/lib/formatCurrency';
import { margenDe } from '@/lib/margen';
import { ejemploCobro } from '@/lib/preciosGuiados';
import { RUTA_LISTAS_PRECIOS } from '@/lib/routes';
import type { ListaPrecios } from '@/types/precios';

const Q = <span className="text-sm font-semibold">Q</span>;

// «Gana Q0.62 (62%)» o el aviso de que se vende bajo el costo.
function gana(valor: string, costo: number): string | undefined {
  const m = margenDe(leerMonto(valor), costo);
  if (!m) return undefined;
  return m.ganancia > 0 ? `Gana ${formatCurrency(m.ganancia)} (${m.porcentaje}%)` : 'Queda por debajo del costo';
}

interface CamposProps { p: PreciosGuiados; costo: number; unidad: string }

export function PrecioNormal({ p, costo, unidad }: CamposProps) {
  const etiqueta = p.b.forma === 'fijo' ? 'Precio de venta' : p.b.forma === 'cantidad' ? `Precio normal, por ${unidad}` : 'Público (precio normal)';
  return (
    <Input label={etiqueta} inputMode="decimal" placeholder="0.00" icon={Q} autoFocus value={p.b.normal} error={p.errores.normal}
      hint={gana(p.b.normal, costo)} onChange={(e) => p.ponerNormal(e.target.value)} />
  );
}

export function PreciosPorCantidad({ p, costo, unidad }: CamposProps) {
  return (
    <div className="flex flex-col gap-3">
      {p.b.rebajas.map((f) => {
        const cuenta = ejemploCobro(Number(f.minimo), leerMonto(f.precio));
        return (
          <div key={f.clave} className="flex flex-col gap-2 rounded-tile bg-light p-3">
            <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto] items-start gap-2">
              <Input label="Al llevar (o más)" inputMode="decimal" placeholder="Ej. 12" value={f.minimo} error={p.errores[`${f.clave}_minimo`]}
                onChange={(e) => p.ponerRebaja(f.clave, 'minimo', e.target.value)} />
              <Input label="Cada una a" inputMode="decimal" placeholder="0.00" icon={Q} value={f.precio} error={p.errores[`${f.clave}_precio`]}
                hint={gana(f.precio, costo)} onChange={(e) => p.ponerRebaja(f.clave, 'precio', e.target.value)} />
              <button type="button" onClick={() => p.quitarRebaja(f.clave)} aria-label={`Quitar el precio desde ${f.minimo || 'esta cantidad'}`}
                className="mt-5 grid size-11 place-items-center rounded-tile text-muted hover:bg-surface hover:text-dark lg:size-10">
                <Trash2 size={17} aria-hidden />
              </button>
            </div>
            {cuenta && <p className="tabular text-sm text-muted">Ejemplo: <span className="font-semibold text-dark">{cuenta}</span></p>}
          </div>
        );
      })}
      {p.errores.general && <p role="alert" className="text-sm font-medium text-gold-dark">{p.errores.general}</p>}
      {!p.lleno && (
        <button type="button" onClick={p.agregarRebaja} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-primary hover:bg-light dark:text-dark">
          <Plus size={16} aria-hidden /> Agregar otra cantidad
        </button>
      )}
      <p className="text-sm text-muted">En la venta, este precio se aplica solo al llegar a esa cantidad.</p>
    </div>
  );
}

export function PreciosPorCliente({ p, costo, listas }: Omit<CamposProps, 'unidad'> & { listas: ListaPrecios[] }) {
  const otras = listas.filter((l) => !l.principal);
  return (
    <div className="flex flex-col gap-3">
      {otras.map((l) => (
        <Input key={l.id} label={l.nombre} inputMode="decimal" placeholder={p.b.normal ? `Igual que Público: ${p.b.normal}` : '0.00'} icon={Q}
          value={p.b.porLista[l.id] ?? ''} error={p.errores[l.id]} hint={gana(p.b.porLista[l.id] ?? '', costo)} onChange={(e) => p.ponerLista(l.id, e.target.value)} />
      ))}
      {otras.length === 0 && <p className="rounded-tile bg-light p-3 text-sm text-dark">Todavía no tiene otro tipo de precio. Cree uno, por ejemplo Mayorista.</p>}
      <Link href={RUTA_LISTAS_PRECIOS} className="inline-flex min-h-11 w-fit items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-primary hover:bg-light dark:text-dark">
        <Plus size={16} aria-hidden /> Crear tipo de precio
      </Link>
      <p className="text-sm text-muted">En la ficha de cada cliente se elige qué precio paga.</p>
    </div>
  );
}
