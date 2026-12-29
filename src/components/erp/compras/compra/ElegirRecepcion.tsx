/**
 * ElegirRecepcion.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Si se entra a «Registrar compra» sin venir de una recepción,
 *            la lista de recepciones que todavía no tienen su compra,
 *            para tocar una.
 *
 * POR QUÉ EXISTE: La compra siempre es de algo que ya entró: primero
 *            bodega recibe y después se registra con su papel. La fecha
 *            ayuda a distinguir entregas del mismo proveedor.
 *
 * USADO EN:   app/(erp)/compras/facturas/nueva/page.tsx
 * ---------------------------------------------------------------
 */
import { CifraTabla } from '@/components/erp/CifraTabla';
import { CheckCircle2, ChevronRight, X } from 'lucide-react';
import Link from 'next/link';
import { VacioErp } from '@/components/erp/VacioErp';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { sinFactura } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_COMPRAS, RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';

export function ElegirRecepcion({ recepciones }: { recepciones: Recepcion[] }) {
  const pendientes = sinFactura(recepciones);
  return (
    <div className="flex w-full flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm font-medium text-muted">Compras</p>
          <h1 className="text-2xl font-semibold tracking-tight">¿De qué entrega es?</h1>
        </div>
        <Link href={RUTA_COMPRAS} className="inline-flex min-h-11 items-center gap-1.5 rounded-tile px-3 text-sm font-semibold text-muted ring-1 ring-line hover:text-dark lg:h-10 lg:min-h-0">
          <X size={16} aria-hidden /> Cancelar
        </Link>
      </header>
      {pendientes.length === 0 ? (
        <VacioErp Icon={CheckCircle2} mensaje="Todas las entregas ya tienen su compra registrada. Primero se recibe la mercadería y después se registra." />
      ) : (
        <ul className="flex flex-col gap-2">
          {pendientes.map((r) => (
            <li key={r.id}>
              <Link href={`${RUTA_NUEVA_FACTURA}?recepcion=${r.id}`} className="flex min-h-11 items-center gap-3 rounded-sheet bg-surface p-4 shadow-card ring-1 ring-line hover:ring-dark">
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold">{r.proveedor}</span>
                  <span className="block text-sm font-normal text-muted">{fechaCorta(r.fecha)} · {r.numero} · {r.ubicacion} · {r.lineas} producto{r.lineas === 1 ? '' : 's'}</span>
                </span>
                <span className="font-semibold"><CifraTabla monto={r.valor} /></span>
                <ChevronRight size={18} className="shrink-0 text-muted" aria-hidden />
              </Link>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
