/**
 * CodigosProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los códigos de barras de cada presentación en la ficha.
 *            En modo edición: escanear o escribir uno, generar uno
 *            interno (EV000001) o quitarlo. Enlace a imprimir etiquetas.
 *
 * POR QUÉ EXISTE: Fase 2b. Lo que no trae código del fabricante (pan,
 *            granel, lo que se empaca en la tienda) necesita uno propio
 *            para venderse con el lector.
 *
 * DEPENDE DE: lib/routes.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Barcode, Printer, Wand2, X } from 'lucide-react';
import Link from 'next/link';
import { type FormEvent, useState } from 'react';
import { nombrePresentable } from '@/lib/catalogo';
import { rutaEtiquetasDe } from '@/lib/routes';
import type { PresentacionProducto, Producto } from '@/types/catalogo';

interface CodigosProductoProps {
  producto: Producto;
  puedeEditar: boolean;
  onAgregar: (presentacionId: string, codigo: string | null) => Promise<void>;
  onQuitar: (barcodeId: string) => Promise<void>;
}

type Acciones = Omit<CodigosProductoProps, 'producto'>;

function Chips({ p, puedeEditar, onQuitar }: { p: PresentacionProducto } & Pick<Acciones, 'puedeEditar' | 'onQuitar'>) {
  if (p.codigosDetalle.length === 0) return <p className="text-xs font-medium text-muted-soft">Sin código</p>;
  return (
    <ul className="flex flex-wrap gap-1.5">
      {p.codigosDetalle.map((c) => (
        <li key={c.id} className="inline-flex h-8 items-center gap-1.5 rounded-full bg-light pl-3 pr-1 font-mono text-xs font-medium ring-1 ring-line">
          {c.codigo}
          {c.interno && <span className="rounded-full bg-primary-soft px-1.5 font-sans text-xs font-medium text-primary">interno</span>}
          {puedeEditar ? (
            <button type="button" onClick={() => void onQuitar(c.id)} aria-label={`Quitar código ${c.codigo}`}
              className="grid h-6 w-6 place-items-center rounded-full text-muted hover:bg-line hover:text-dark"><X size={13} aria-hidden /></button>
          ) : <span className="w-2" />}
        </li>
      ))}
    </ul>
  );
}

// Un lector USB escribe el código y manda Enter: por eso es un formulario.
function Agregar({ p, onAgregar }: { p: PresentacionProducto; onAgregar: Acciones['onAgregar'] }) {
  const [codigo, setCodigo] = useState('');
  const enviar = (e: FormEvent) => {
    e.preventDefault();
    if (codigo.trim()) void onAgregar(p.id, codigo.trim()).then(() => setCodigo(''), () => undefined);
  };
  return (
    <form onSubmit={enviar} className="flex flex-wrap gap-2">
      <input value={codigo} onChange={(e) => setCodigo(e.target.value)} placeholder="Escanee o ingrese el código" aria-label={`Código para ${p.nombre}`}
        className="h-10 min-w-0 flex-1 rounded-tile bg-surface px-3 font-mono text-base lg:text-sm font-medium ring-1 ring-line placeholder:font-sans focus:outline-none focus:ring-primary" />
      <button type="submit" className="min-h-11 rounded-tile bg-fuerte px-3 text-xs font-medium text-fuerte-ink hover:bg-fuerte-soft lg:h-10 lg:min-h-0">Agregar</button>
      <button type="button" onClick={() => void onAgregar(p.id, null).catch(() => undefined)}
        className="inline-flex min-h-11 items-center gap-1.5 rounded-tile bg-surface px-3 text-xs font-medium text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
        <Wand2 size={14} aria-hidden /> Generar interno
      </button>
    </form>
  );
}

export function CodigosProducto({ producto, puedeEditar, onAgregar, onQuitar }: CodigosProductoProps) {
  const [error, setError] = useState<string | null>(null);
  // Atrapa el error del servidor (código en uso, inválido) y lo muestra aquí.
  const conAviso = <A extends unknown[]>(fn: (...a: A) => Promise<void>) => async (...a: A) => {
    setError(null);
    try {
      await fn(...a);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo.');
      throw err;
    }
  };
  const agregar = conAviso(onAgregar);
  const quitar = conAviso(onQuitar);
  return (
    <section className="flex flex-col gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line" aria-label="Códigos de barras">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-semibold"><Barcode size={18} aria-hidden /> Códigos de barras</h2>
        <Link href={rutaEtiquetasDe(producto.id)} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <Printer size={16} aria-hidden /> Imprimir etiquetas
        </Link>
      </div>
      {error && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{error}</p>}
      <ul className="flex flex-col gap-3">
        {producto.presentaciones.map((p) => (
          <li key={p.id} className="flex flex-col gap-2 border-t border-line pt-3 first:border-0 first:pt-0">
            <p className="text-sm font-semibold">{nombrePresentable(p.nombre)}</p>
            <Chips p={p} puedeEditar={puedeEditar} onQuitar={(id) => quitar(id).catch(() => undefined)} />
            {puedeEditar && <Agregar p={p} onAgregar={agregar} />}
          </li>
        ))}
      </ul>
    </section>
  );
}
