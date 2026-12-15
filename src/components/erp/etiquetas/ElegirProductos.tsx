/**
 * ElegirProductos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Buscador de productos para la cola de etiquetas: cada
 *            presentación con su código y un botón "+" (o "Generar
 *            código" si todavía no tiene).
 *
 * POR QUÉ EXISTE: En la tienda se etiqueta lo que entra; se busca por
 *            nombre o se escanea el código con el lector.
 *
 * DEPENDE DE: lib/catalogo.ts, hooks/useEtiquetas.ts (itemDe)
 * USADO EN:   components/erp/etiquetas/Etiquetas.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Plus, Search, Wand2 } from 'lucide-react';
import { useMemo, useState } from 'react';
import { Input } from '@/components/ui/Input';
import { itemDe } from '@/hooks/useEtiquetas';
import { filtrarProductos } from '@/lib/catalogo';
import { MAX_RESULTADOS_ETIQUETAS } from '@/lib/constants';
import type { Producto } from '@/types/catalogo';
import type { ItemEtiqueta } from '@/types/etiquetas';

interface ElegirProductosProps {
  productos: Producto[];
  enviando: boolean;
  onAgregar: (items: ItemEtiqueta[]) => void;
  onGenerar: (presentacionId: string) => void;
}

const BOTON = 'inline-flex min-h-11 flex-none items-center gap-1.5 rounded-tile px-3 text-xs font-medium disabled:opacity-50 lg:h-9 lg:min-h-0';

function Presentaciones({ producto, enviando, onAgregar, onGenerar }: Omit<ElegirProductosProps, 'productos'> & { producto: Producto }) {
  return (
    <ul className="flex flex-col gap-1.5">
      {producto.presentaciones.map((p) => {
        const item = itemDe(producto, p);
        return (
          <li key={p.id} className="flex items-center justify-between gap-2 rounded-tile bg-light px-3 py-2">
            <div className="min-w-0">
              <p className="truncate text-sm font-medium">{p.nombre}</p>
              <p className="truncate font-mono text-xs text-muted">{item?.codigo ?? 'Sin código'}</p>
            </div>
            {item ? (
              <button type="button" onClick={() => onAgregar([item])} aria-label={`Agregar ${producto.nombre} ${p.nombre}`}
                className={`${BOTON} bg-fuerte text-fuerte-ink hover:bg-fuerte-soft`}><Plus size={16} aria-hidden /> Agregar</button>
            ) : (
              <button type="button" disabled={enviando} onClick={() => onGenerar(p.id)}
                className={`${BOTON} bg-surface text-muted ring-1 ring-line hover:text-dark`}><Wand2 size={15} aria-hidden /> Generar código</button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

export function ElegirProductos({ productos, ...acciones }: ElegirProductosProps) {
  const [texto, setTexto] = useState('');
  const encontrados = useMemo(
    () => filtrarProductos(productos, { texto, tipo: 'todos', archivados: false, categoria: '' }),
    [productos, texto],
  );
  const visibles = encontrados.slice(0, MAX_RESULTADOS_ETIQUETAS);
  return (
    <section className="flex flex-col gap-3" aria-label="Elegir productos">
      <Input icon={<Search size={18} aria-hidden />} placeholder="Buscá o escaneá un código" value={texto}
        onChange={(e) => setTexto(e.target.value)} aria-label="Buscar producto" />
      {visibles.length === 0 && <p className="rounded-card bg-surface p-6 text-center text-sm font-medium text-muted ring-1 ring-line">Nada coincide con tu búsqueda.</p>}
      <ul className="flex flex-col gap-2">
        {visibles.map((producto) => (
          <li key={producto.id} className="flex flex-col gap-2 rounded-card bg-surface p-3 ring-1 ring-line">
            <p className="font-semibold">{producto.nombre}</p>
            <Presentaciones producto={producto} {...acciones} />
          </li>
        ))}
      </ul>
      {encontrados.length > visibles.length && (
        <p className="text-center text-xs font-medium text-muted-soft">Hay {encontrados.length - visibles.length} más: escribí más letras para encontrarlos.</p>
      )}
    </section>
  );
}
