/**
 * FranjaDatos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las cifras de una ficha en una sola caja: en columnas parejas en PC y
 *            de dos en dos en teléfono.
 *
 * POR QUÉ EXISTE: Seis tarjetas llenaban la pantalla y tapaban lo importante (dueño,
 *            28-dic-2026). Con pocas cifras, todas a la vista sin deslizar.
 *
 * DEPENDE DE: lib/cifrasDetalle.ts (tipo)
 * USADO EN:   ficha/HistorialCompras.tsx y los resúmenes de cliente, proveedor y producto
 * ---------------------------------------------------------------
 */
import type { CifraFranja, TonoCifra } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';

const TONO: Record<TonoCifra, string> = { normal: 'text-dark', favor: 'text-mint-dark', atender: 'text-gold-ink', apagado: 'text-muted' };

// Siempre en columnas parejas; si sobra una, ocupa el ancho.
const columnas = (n: number) => (n > 5 ? 'grid-cols-2 sm:grid-cols-3 xl:grid-cols-6' : n === 5 ? 'grid-cols-2 xl:grid-cols-5' : n === 4 ? 'grid-cols-2 xl:grid-cols-4' : n === 3 ? 'grid-cols-2 sm:grid-cols-3' : n === 2 ? 'grid-cols-2' : 'grid-cols-1');
const sobra = (n: number) => (n === 5 ? 'last:col-span-2 xl:last:col-span-1' : n === 3 ? 'last:col-span-2 sm:last:col-span-1' : '');

export function FranjaDatos({ cifras, etiqueta }: { cifras: CifraFranja[]; etiqueta: string }) {
  return (
    // Las líneas entre casillas son el fondo, que se asoma por la separación.
    <dl aria-label={etiqueta} className={cn('grid gap-px overflow-hidden rounded-sheet bg-line shadow-card ring-1 ring-line', columnas(cifras.length))}>
      {cifras.map(({ texto, valor, tono = 'normal', nota }) => (
        <div key={texto} className={cn('min-w-0 px-4 py-3.5', tono === 'favor' ? 'bg-mint-soft' : 'bg-surface', sobra(cifras.length))}>
          <dt className="text-xs text-muted">{texto}</dt>
          <dd className={cn('tabular mt-0.5 break-words text-lg font-semibold leading-snug tracking-tight xl:text-xl', TONO[tono])}>{valor}</dd>
          {nota && <dd className="mt-0.5 text-xs leading-snug text-muted">{nota}</dd>}
        </div>
      ))}
    </dl>
  );
}
