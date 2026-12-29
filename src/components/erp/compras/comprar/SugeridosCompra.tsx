/**
 * SugeridosCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: El panel lateral de sugerencias: lo que hay por reponer y lo que se compra siempre, explicado uno por uno.
 *
 * POR QUÉ EXISTE: Desaparecían al agregarlas y no decían por qué comprar (dueño, 29-dic-2026).
 *
 * DEPENDE DE: FilaSugerida, ui/Hoja.tsx, hooks/useSugeridosCompra.ts
 * USADO EN:   PasoPuntoCompra
 * ---------------------------------------------------------------
 */
'use client';

import { Hoja } from '@/components/ui/Hoja';
import type { SugeridosDeCompra } from '@/hooks/useSugeridosCompra';
import { hoyGT } from '@/lib/dates';
import type { Sugerido } from '@/lib/sugeridosCompra';
import type { Producto } from '@/types/catalogo';
import { FilaSugerida } from './FilaSugerida';

interface SugeridosCompraProps { proveedor: string; productos: Producto[]; sugeridos: SugeridosDeCompra }

function Grupo({ titulo, lista, productos, sugeridos: s }: Omit<SugeridosCompraProps, 'proveedor'> & { titulo: string; lista: Sugerido[] }) {
  if (lista.length === 0) return null;
  const hoy = hoyGT();
  return (
    <section>
      <h3 className="mb-2.5 flex items-baseline justify-between gap-3 text-lg font-semibold tracking-tight text-dark">{titulo}<span className="text-sm font-normal text-muted">{lista.length} {lista.length === 1 ? 'producto' : 'productos'}</span></h3>
      <ul className="flex flex-col gap-3">
        {lista.map((x) => {
          const producto = productos.find((p) => p.id === x.id);
          return producto && <FilaSugerida key={x.id} s={x} producto={producto} existencia={s.existencia.get(x.id)} puesto={s.puestos.has(x.id)} hoy={hoy} onAgregar={() => s.agregar(x)} />;
        })}
      </ul>
    </section>
  );
}

export function SugeridosCompra({ proveedor, ...p }: SugeridosCompraProps) {
  const { sugeridos: s } = p;
  if (!s.abierto) return null;
  return (
    <Hoja lateral tamano="medio" titulo="Sugerencias de compra" subtitulo={proveedor} onCerrar={s.cerrar}>
      <Grupo titulo="Por reponer" lista={s.reponer} {...p} />
      <Grupo titulo="Compra habitual" lista={s.habituales} {...p} />
      <div className="sticky -bottom-6 z-10 -mx-1 -mb-6 bg-surface px-1 pb-6 pt-3 md:mt-auto">
        <button type="button" onClick={s.cerrar}
          className="min-h-12 w-full rounded-tile bg-primary px-4 text-sm font-semibold text-white hover:bg-primary-dark focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">Continuar con la compra</button>
      </div>
    </Hoja>
  );
}
