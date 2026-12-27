/**
 * HojaPrecio.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Panel «Cambiar precio» de una presentación: pregunta cómo la
 *            vende y pide solo los montos de esa forma.
 *
 * POR QUÉ EXISTE: Poner precios es lo que más costó en la prueba con el
 *            cliente (dueño, 27-dic-2026).
 *
 * DEPENDE DE: hooks/usePreciosGuiados.ts, ui/Hoja
 * USADO EN:   productos/ficha/TablaPrecios.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Layers3, Tag, Users, type LucideIcon } from 'lucide-react';
import { FormAlert } from '@/components/auth/AuthHeading';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import { usePreciosGuiados, type GuardarPrecio, type PreciosGuiados } from '@/hooks/usePreciosGuiados';
import { nombrePresentable } from '@/lib/catalogo';
import { cn } from '@/lib/cn';
import type { FilaPresentacion } from '@/lib/fichaCosto';
import { formatCurrency } from '@/lib/formatCurrency';
import { FORMAS_PRECIO, type FormaPrecio } from '@/lib/preciosGuiados';
import type { ListaPrecios, PrecioVigente } from '@/types/precios';
import { PrecioNormal, PreciosPorCantidad, PreciosPorCliente } from './CamposPrecio';

interface HojaPrecioProps {
  f: FilaPresentacion;
  // Activas, la principal primero.
  listas: ListaPrecios[];
  precios: PrecioVigente[];
  onGuardar: GuardarPrecio;
  onCerrar: () => void;
}

const ICONO: Record<FormaPrecio, LucideIcon> = { fijo: Tag, cantidad: Layers3, cliente: Users };

function ElegirForma({ p }: { p: PreciosGuiados }) {
  return (
    <fieldset className="flex flex-col gap-2">
      <legend className="mb-2 text-sm font-semibold text-dark">¿Cómo lo cobra?</legend>
      {FORMAS_PRECIO.map(({ valor, titulo, texto }) => {
        const Icono = ICONO[valor];
        const elegida = p.b.forma === valor;
        return (
          <label key={valor} className={cn('flex min-h-14 cursor-pointer items-center gap-3 rounded-tile px-3.5 py-2 ring-1 focus-within:ring-2 focus-within:ring-primary', elegida ? 'bg-primary-soft ring-primary' : 'bg-surface ring-line hover:bg-light')}>
            <input type="radio" name="forma-precio" value={valor} checked={elegida} onChange={() => p.elegir(valor)} className="size-4 flex-none accent-primary" />
            <span className="min-w-0 flex-1 leading-tight"><span className="block text-sm font-semibold text-dark">{titulo}</span><span className="block text-sm text-muted">{texto}</span></span>
            <Icono size={19} strokeWidth={1.75} className="flex-none text-primary dark:text-dark" aria-hidden />
          </label>
        );
      })}
    </fieldset>
  );
}

export function HojaPrecio({ f, listas, precios, onGuardar, onCerrar }: HojaPrecioProps) {
  const p = usePreciosGuiados({ listas, precios, presId: f.id, onGuardar });
  const nombre = nombrePresentable(f.nombre);
  const campos = { p, costo: f.costo, unidad: nombre.toLowerCase() };
  const guardar = async () => { if (await p.guardar()) onCerrar(); };
  return (
    <Hoja lateral titulo={`Precio · ${nombre}`} subtitulo={f.costo > 0 ? `Le cuesta ${formatCurrency(f.costo)}` : 'Sin costo registrado'} onCerrar={onCerrar} onEnviar={() => void guardar()}>
      <ElegirForma p={p} />
      <PrecioNormal {...campos} />
      {p.b.forma === 'cantidad' && <PreciosPorCantidad {...campos} />}
      {p.b.forma === 'cliente' && <PreciosPorCliente p={p} costo={f.costo} listas={listas} />}
      {p.aviso && <p role="status" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{p.aviso}</p>}
      <FormAlert message={p.errorServidor} />
      <Button type="submit" size="lg" fullWidth className="md:mt-auto" disabled={p.enviando}>{p.enviando ? 'Guardando…' : 'Guardar precio'}</Button>
    </Hoja>
  );
}
