/**
 * HojaSugerencias.tsx
 *
 * PROPÓSITO:  Ventana que aparece al elegir proveedor: lo que se está agotando y lo que
 *             se le compra seguido, cada producto con su botón Agregar.
 * POR QUÉ EXISTE: Las sugerencias dentro de la pantalla la llenaban demasiado (dueño,
 *             26-dic-2026). Aquí se agrega lo que se necesite y se cierra.
 * DEPENDE DE: hooks/useSugerenciasProveedor.ts, hooks/useRegularesProveedor.ts, components/ui/Hoja.tsx
 * USADO EN:   compras/comprar/PasoArmarCompra.tsx
 */
'use client';

import { Check, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Hoja } from '@/components/ui/Hoja';
import type { RegularesProveedor } from '@/hooks/useRegularesProveedor';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { fechaCorta, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import type { ProductoRecomendado } from '@/lib/recomendacionCompras';
import type { ProductoRegular } from '@/lib/regularesProveedor';
import type { Producto } from '@/types/catalogo';
import { IconoProducto } from '../../productos/lista/ComunProductos';
import { textoCantidadSugerida, textoEstado } from '../sugerencias/FilaSugerenciaProveedor';

interface HojaSugerenciasProps {
  proveedor: string;
  sugerencias: SugerenciasProveedor;
  regulares: RegularesProveedor;
  puestos: ReadonlySet<string>;
  tipos: ReadonlyMap<string, Producto>;
  onAgregar: (p: Producto, presentacionId?: string) => void;
  // La persona la abrió con el botón: se muestra aunque no haya nada que sugerir.
  pedida: boolean;
  onCerrar: () => void;
}

interface FilaProps { nombre: string; tipo: Producto['tipo'] | undefined; detalle: string; nota: string; agregado: boolean; onAgregar: () => void }

function Fila({ nombre, tipo, detalle, nota, agregado, onAgregar }: FilaProps) {
  return (
    <li className="flex items-center gap-3 py-2.5">
      <IconoProducto tipo={tipo ?? 'presentacion'} />
      <div className="min-w-0 flex-1">
        <p className="break-words text-sm font-semibold leading-snug text-dark">{nombre}</p>
        <p className="text-xs text-muted">{detalle}</p>
        <p className="text-xs text-muted">{nota}</p>
      </div>
      {agregado ? (
        <span className="inline-flex flex-none items-center gap-1 text-xs font-semibold text-mint-dark"><Check size={15} aria-hidden /> Agregado</span>
      ) : (
        <button type="button" onClick={onAgregar} aria-label={`Agregar ${nombre}`}
          className="grid size-11 flex-none place-items-center rounded-full bg-primary text-white hover:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 lg:size-9">
          <Plus size={18} aria-hidden />
        </button>
      )}
    </li>
  );
}

function PorAgotarse({ items, p }: { items: ProductoRecomendado[]; p: HojaSugerenciasProps }) {
  const faltan = items.filter((it) => !p.puestos.has(it.productoId));
  if (items.length === 0) return null;
  return (
    <section aria-label="Por agotarse">
      <div className="flex min-h-11 items-center justify-between gap-2">
        <h3 className="text-sm font-semibold text-dark">Por agotarse</h3>
        {faltan.length > 1 && <button type="button" onClick={() => p.sugerencias.agregar(faltan)} className="min-h-11 px-1 text-sm font-semibold text-primary underline-offset-2 hover:underline dark:text-dark">Agregar todo</button>}
      </div>
      <ul className="divide-y divide-line">
        {items.map((it) => (
          <Fila key={it.productoId} nombre={it.nombre} tipo={p.tipos.get(it.productoId)?.tipo} detalle={textoEstado(it)}
            nota={`Se sugiere: ${textoCantidadSugerida(it)}${it.ultimoCostoPresentacion === null ? '' : ` · ${formatCurrency(it.ultimoCostoPresentacion)} c/u`}`}
            agregado={p.puestos.has(it.productoId)} onAgregar={() => p.sugerencias.agregar([it])} />
        ))}
      </ul>
    </section>
  );
}

function Regulares({ items, p }: { items: ProductoRegular[]; p: HojaSugerenciasProps }) {
  if (items.length === 0) return null;
  const hoy = hoyGT();
  return (
    <section aria-label="Compra con frecuencia">
      <h3 className="flex min-h-11 items-center text-sm font-semibold text-dark">Compra con frecuencia</h3>
      <ul className="divide-y divide-line">
        {items.map((r) => (
          <Fila key={r.producto.id} nombre={r.producto.nombre} tipo={r.producto.tipo}
            detalle={`Último costo: ${formatCurrency(r.costo)} · ${nombrePresentable(r.presentacion)}`}
            nota={`En ${r.veces} ${enPlural(r.veces, 'compra')} · ${fechaCorta(r.fecha, hoy)}`}
            agregado={p.puestos.has(r.producto.id)} onAgregar={() => p.onAgregar(r.producto, r.presentacionId)} />
        ))}
      </ul>
    </section>
  );
}

export function HojaSugerencias(p: HojaSugerenciasProps) {
  // Copia de lo sugerido al abrir: lo agregado sigue a la vista, marcado, en vez de desaparecer.
  const [porAgotarse, setPorAgotarse] = useState<ProductoRecomendado[] | null>(null);
  const cargando = p.sugerencias.isLoading || p.regulares.isLoading;
  const items = p.sugerencias.error ? null : p.sugerencias.items;
  useEffect(() => {
    if (!cargando) setPorAgotarse((antes) => antes ?? items ?? []);
  }, [cargando, items]);
  if (porAgotarse === null) return null;
  const ids = new Set(porAgotarse.map((it) => it.productoId));
  const regulares = p.regulares.items.filter((r) => !ids.has(r.producto.id));
  const nada = porAgotarse.length === 0 && regulares.length === 0;
  if (nada && !p.pedida) return null;
  return (
    <Hoja lateral titulo="Sugerencias de compra" subtitulo={p.proveedor} onCerrar={p.onCerrar} onEnviar={p.onCerrar}>
      {nada && <p className="py-4 text-center text-sm text-muted">Todavía no hay compras anteriores a este proveedor.</p>}
      <PorAgotarse items={porAgotarse} p={p} />
      <Regulares items={regulares} p={p} />
      <Button type="submit" className="w-full">{p.puestos.size > 0 ? 'Continuar con la compra' : 'Continuar sin agregar'}</Button>
    </Hoja>
  );
}
