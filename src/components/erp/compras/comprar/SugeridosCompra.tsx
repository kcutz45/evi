/**
 * SugeridosCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Sugerencias del proveedor elegido: un resumen siempre a la vista y el panel lateral que las explica una por una.
 *
 * POR QUÉ EXISTE: Desaparecían al agregarlas y no decían por qué comprar (dueño, 29-dic-2026). El panel se abre solo al elegir proveedor si hay algo por reponer.
 *
 * DEPENDE DE: FilaSugerida, ui/Hoja.tsx, lib/sugeridosCompra.ts
 * USADO EN:   PasoPuntoCompra
 * ---------------------------------------------------------------
 */
'use client';

import { ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { Hoja } from '@/components/ui/Hoja';
import type { RegularesProveedor } from '@/hooks/useRegularesProveedor';
import type { SugerenciasProveedor } from '@/hooks/useSugerenciasProveedor';
import { hoyGT } from '@/lib/dates';
import { porReponer, unirSugeridos, type Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import type { DatosInventario } from '@/types/inventario';
import { FilaSugerida } from './FilaSugerida';

interface SugeridosCompraProps {
  proveedor: string;
  datos: DatosInventario;
  sugerencias: SugerenciasProveedor;
  regulares: RegularesProveedor;
  puestos: ReadonlySet<string>;
  onAgregar: (p: Producto, presentacionId?: string, cantidad?: number) => void;
}

const porProducto = (d: DatosInventario) => new Map(d.existencias.map((e) => [e.producto.id, e]));

function Grupo({ titulo, lista, ...p }: { titulo: string; lista: Sugerido[] } & Pick<SugeridosCompraProps, 'datos' | 'puestos'> & { onAgregar: (s: Sugerido) => void }) {
  if (lista.length === 0) return null;
  const hoy = hoyGT();
  const existencia = porProducto(p.datos);
  return (
    <section>
      <h3 className="mb-2.5 flex items-baseline justify-between gap-3 text-lg font-semibold tracking-tight text-dark">{titulo}<span className="text-sm font-normal text-muted">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}</span></h3>
      <ul className="flex flex-col gap-3">
        {lista.map((s) => {
          const producto = p.datos.productos.find((x) => x.id === s.id);
          return producto && <FilaSugerida key={s.id} s={s} producto={producto} existencia={existencia.get(s.id)} puesto={p.puestos.has(s.id)} hoy={hoy} onAgregar={() => p.onAgregar(s)} />;
        })}
      </ul>
    </section>
  );
}

// Escribiendo o escaneando no se interrumpe.
const estaEscribiendo = () => document.activeElement instanceof HTMLInputElement && document.activeElement.value !== '';

function resumen(reponer: number, habituales: number, puestas: number): string {
  if (reponer + habituales === 0) return 'Sin compras anteriores con este proveedor.';
  return [reponer > 0 && `${reponer} por reponer`, habituales > 0 && `${habituales} de compra habitual`, puestas > 0 && `${puestas} en el ticket`].filter(Boolean).join(' · ');
}

export function SugeridosCompra({ proveedor, datos, sugerencias, regulares, puestos, onAgregar }: SugeridosCompraProps) {
  const [abierto, setAbierto] = useState(false);
  const ofrecido = useRef(false);
  const cargando = sugerencias.isLoading || regulares.isLoading;
  const lista = unirSugeridos(sugerencias.error ? [] : sugerencias.todas, regulares.items, porProducto(datos));
  const reponer = lista.filter(porReponer);
  const habituales = lista.filter((s) => !porReponer(s));
  const ofrecer = !cargando && reponer.length > 0;
  useEffect(() => {
    if (!ofrecer || ofrecido.current) return;
    ofrecido.current = true;
    if (puestos.size === 0 && !estaEscribiendo()) setAbierto(true);
  }, [ofrecer, puestos]);
  const agregar = (s: Sugerido) => { if (s.urgente) sugerencias.agregar([s.item]); else onAgregar(s.item.producto, s.item.presentacionId, Math.max(1, s.reponer)); };
  const comun = { datos, puestos, onAgregar: agregar };
  return (
    <section aria-label="Sugerencias de compra" className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-sheet bg-surface px-4 py-3 shadow-card ring-1 ring-line">
      <div className="min-w-0">
        <h2 className="text-base font-semibold text-dark">Sugerencias de compra</h2>
        <p role="status" className="text-sm text-muted">{cargando ? 'Calculando…' : resumen(reponer.length, habituales.length, lista.filter((s) => puestos.has(s.id)).length)}</p>
      </div>
      {!cargando && lista.length > 0 && (
        <button type="button" onClick={() => setAbierto(true)}
          className="inline-flex min-h-11 items-center gap-1 rounded-tile bg-primary-soft px-3.5 text-sm font-semibold text-primary hover:bg-primary hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary dark:text-dark">Ver sugerencias <ChevronRight size={16} aria-hidden /></button>
      )}
      {abierto && (
        <Hoja lateral tamano="medio" titulo="Sugerencias de compra" subtitulo={proveedor} onCerrar={() => setAbierto(false)}>
          <Grupo titulo="Por reponer" lista={reponer} {...comun} />
          <Grupo titulo="Compra habitual" lista={habituales} {...comun} />
          <div className="sticky -bottom-6 z-10 -mx-1 -mb-6 bg-surface px-1 pb-6 pt-3 md:mt-auto">
            <button type="button" onClick={() => setAbierto(false)}
              className="min-h-12 w-full rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Continuar con la compra</button>
          </div>
        </Hoja>
      )}
    </section>
  );
}
