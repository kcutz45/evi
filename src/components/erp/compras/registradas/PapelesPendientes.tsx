/**
 * PapelesPendientes.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Alerta dorada con la lista de papeles que faltan: entregas
 *            que entraron a bodega sin registrar su compra, y compras que
 *            se guardaron sin el número de la factura o el recibo. Si la
 *            compra de una entrega se anuló, lo dice; y una entrega que no
 *            llegó se puede anular desde aquí.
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
  puedeAnular: boolean;
  onAnotar: (f: Factura) => void;
  onAnularEntrega: (r: Recepcion) => void;
}

const SECUNDARIA = 'inline-flex min-h-11 flex-1 shrink-0 items-center justify-center rounded-tile sm:flex-none px-3 text-xs font-medium text-muted ring-1 ring-line hover:bg-light hover:text-dark lg:h-8 lg:min-h-0';
const ACCION = 'inline-flex min-h-11 flex-1 shrink-0 items-center justify-center rounded-tile sm:flex-none bg-fuerte px-3 text-xs font-semibold text-fuerte-ink hover:bg-fuerte-soft lg:h-8 lg:min-h-0';

interface PapelProps {
  Icon: LucideIcon;
  que: string;
  detalle: string;
  nota?: string;
  children: ReactNode;
}

function Papel({ Icon, que, detalle, nota, children }: PapelProps) {
  return (
    <li className="flex flex-wrap items-center gap-2.5 rounded-tile bg-surface p-2.5 ring-1 ring-line">
      <Icon size={20} className="shrink-0 text-gold-dark" aria-hidden />
      {/* Ancho mínimo: si no caben los botones, bajan de línea en vez de cortar el texto. */}
      <div className="min-w-[14rem] flex-1">
        <p className="font-semibold">{que}</p>
        <p className="truncate text-sm font-normal text-muted">{detalle}</p>
        {nota && <p className="text-xs font-medium text-gold-ink">{nota}</p>}
      </div>
      <div className="flex w-full flex-wrap gap-2 sm:w-auto">{children}</div>
    </li>
  );
}

// Por qué volvió a pedir papel una entrega que ya tenía compra.
const notaEntrega = (r: Recepcion) => (r.compraAnulada ? `Su compra se anuló el ${fechaCorta(r.compraAnulada)}: registrala de nuevo.` : undefined);

export function PapelesPendientes({ sinRegistrar, sinNumero, puedeEditar, puedeAnular, onAnotar, onAnularEntrega }: PapelesPendientesProps) {
  const total = sinRegistrar.length + sinNumero.length;
  if (total === 0) return null;
  return (
    <section aria-labelledby="papeles" className="flex flex-col gap-2 rounded-card bg-gold-soft p-3 ring-1 ring-gold md:p-3.5">
      <div className="flex items-start gap-2 text-gold-ink">
        <AlertTriangle size={20} className="mt-0.5 shrink-0" aria-hidden />
        <div>
          <h2 id="papeles" className="scroll-mt-5 font-semibold">Te {total === 1 ? 'falta 1 papel' : `faltan ${total} papeles`} por anotar</h2>
          <p className="text-sm font-normal">Anotalos cuando tengas el papel en la mano; si se deja para después, se olvida.</p>
        </div>
      </div>
      <ul className="grid gap-2 xl:grid-cols-2">
        {sinRegistrar.map((r) => (
          <Papel key={r.id} Icon={PackageOpen} que={`Entrega ${r.numero} sin registrar`} nota={notaEntrega(r)}
            detalle={`${r.proveedor} · ${fechaCorta(r.fecha)} · ${formatCurrency(r.valor)}`}>
            {puedeAnular && <button type="button" onClick={() => onAnularEntrega(r)} className={SECUNDARIA}>Anular entrega</button>}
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
