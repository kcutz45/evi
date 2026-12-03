/**
 * PapelesPendientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Alerta dorada con la lista de papeles que faltan: entregas
 *            que entraron a bodega sin registrar su compra, y compras que
 *            se guardaron sin el número de la factura o el recibo.
 *
 * POR QUÉ EXISTE: Si el papel no se anota el mismo día, se olvida. Esta
 *            lista queda arriba hasta que no falte nada, con el botón para
 *            resolver cada uno. Solo pinta.
 *
 * DEPENDE DE: lib/comprasRegistradas.ts, lib/routes.ts
 * USADO EN:   components/erp/compras/ListaFacturas.tsx
 * ---------------------------------------------------------------
 */
import { AlertTriangle, FileText, PackageOpen, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { fechaCorta } from '@/lib/comprasRegistradas';
import { formatCurrency } from '@/lib/formatCurrency';
import { RUTA_NUEVA_FACTURA } from '@/lib/routes';
import type { Recepcion } from '@/types/compras';
import type { Factura } from '@/types/facturas';

interface PapelesPendientesProps {
  sinRegistrar: Recepcion[];
  sinNumero: Factura[];
  puedeEditar: boolean;
  onAnotar: (f: Factura) => void;
}

const ACCION = 'inline-flex h-10 w-full shrink-0 items-center justify-center rounded-tile sm:w-auto bg-fuerte px-4 text-sm font-black text-fuerte-ink hover:bg-fuerte-soft';

interface PapelProps {
  Icon: LucideIcon;
  que: string;
  detalle: string;
  children: ReactNode;
}

function Papel({ Icon, que, detalle, children }: PapelProps) {
  return (
    <li className="flex flex-wrap items-center gap-3 rounded-tile bg-surface p-3 ring-1 ring-line">
      <Icon size={20} className="shrink-0 text-gold-dark" aria-hidden />
      <div className="min-w-0 flex-1">
        <p className="font-black">{que}</p>
        <p className="truncate text-sm font-semibold text-muted">{detalle}</p>
      </div>
      {children}
    </li>
  );
}

export function PapelesPendientes({ sinRegistrar, sinNumero, puedeEditar, onAnotar }: PapelesPendientesProps) {
  const total = sinRegistrar.length + sinNumero.length;
  if (total === 0) return null;
  return (
    <section aria-labelledby="papeles" className="flex flex-col gap-3 rounded-card bg-gold-soft p-4 ring-1 ring-gold md:p-5">
      <div className="flex items-start gap-2 text-gold-ink">
        <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden />
        <div>
          <h2 id="papeles" className="font-black">Te {total === 1 ? 'falta 1 papel' : `faltan ${total} papeles`} por anotar</h2>
          <p className="text-sm font-semibold">Anotalos cuando tengas el papel en la mano; si se deja para después, se olvida.</p>
        </div>
      </div>
      <ul className="grid gap-2 xl:grid-cols-2">
        {sinRegistrar.map((r) => (
          <Papel key={r.id} Icon={PackageOpen} que={`Entrega ${r.numero} sin registrar`} detalle={`${r.proveedor} · ${fechaCorta(r.fecha)} · ${formatCurrency(r.valor)}`}>
            {puedeEditar && <Link href={`${RUTA_NUEVA_FACTURA}?recepcion=${r.id}`} className={ACCION}>Registrar</Link>}
          </Papel>
        ))}
        {sinNumero.map((f) => (
          <Papel key={f.id} Icon={FileText} que={f.numero} detalle={`${f.proveedor} · ${fechaCorta(f.fecha)} · ${formatCurrency(f.total)}`}>
            {puedeEditar && <button type="button" onClick={() => onAnotar(f)} className={ACCION}>Anotar número</button>}
          </Papel>
        ))}
      </ul>
    </section>
  );
}
