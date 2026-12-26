/**
 * FranjaNumeros.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Franja de cifras arriba de un detalle (Total · Pagado ·
 *            Quedó fiado…), cada una con su tono: normal, a favor (menta),
 *            para atender (dorado) o sin efecto (anulada).
 *
 * POR QUÉ EXISTE: En Alegra el detalle de un documento abre con sus
 *            cifras y se entiende el saldo de un vistazo
 *            (docs/ERP_PROGRESO.md §8.2, idea 1). Antes, en EVI el total
 *            y lo fiado quedaban al final de la ventana. Solo pinta;
 *            nunca rojo.
 *
 * USADO EN:   components/erp/caja/turno/HojaDetalleVenta.tsx,
 *             components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import type { CifraFranja, TonoCifra } from '@/lib/cifrasDetalle';
import { cn } from '@/lib/cn';

const TONO: Record<TonoCifra, string> = {
  normal: 'bg-surface text-dark ring-line',
  favor: 'bg-mint-soft text-mint-ink ring-mint/30 dark:text-mint-dark',
  atender: 'bg-gold-soft text-gold-ink ring-gold-dark/25',
  apagado: 'bg-surface text-muted ring-line',
};

export function FranjaNumeros({ cifras, etiqueta }: { cifras: CifraFranja[]; etiqueta: string }) {
  return (
    <dl aria-label={etiqueta} className={cn('grid grid-cols-2 gap-2.5', cifras.length === 3 ? 'md:grid-cols-3' : cifras.length > 2 && 'md:grid-cols-4')}>
      {cifras.map(({ texto, valor, tono = 'normal', nota }, i) => (
        <div key={texto} className={cn('flex min-w-0 flex-col rounded-sheet px-3.5 py-3 text-left shadow-card ring-1 md:px-4', TONO[tono], cifras.length === 3 && i === 2 && 'col-span-2 md:col-span-1')}>
          <dt className="text-xs font-medium opacity-80">{texto}</dt>
          <dd className="tabular line-clamp-3 break-words md:line-clamp-2 text-lg font-semibold leading-tight tracking-tight md:text-xl">{valor}</dd>
          {nota && <dd className="mt-0.5 text-xs font-normal opacity-80">{nota}</dd>}
        </div>
      ))}
    </dl>
  );
}
