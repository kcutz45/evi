/**
 * ListaPagosHechos.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Los pagos a proveedores: fecha, proveedor, qué cubrió, de dónde salió y cuánto.
 *
 * POR QUÉ EXISTE: Tabla en computadora y dos líneas en el celular; anular se hace en la cuenta del proveedor.
 *
 * DEPENDE DE: CifraTabla, lib/porPagarTextos.ts
 * USADO EN:   pagos/PantallaPagosHechos.tsx
 * ---------------------------------------------------------------
 */
import Link from 'next/link';
import { cn } from '@/lib/cn';
import { fechaConAnio } from '@/lib/dates';
import { nombreFormaPagoProveedor } from '@/lib/porPagarTextos';
import { rutaProveedor } from '@/lib/routes';
import type { PagoDelMes } from '@/types/porPagar';
import { CifraTabla } from '../../CifraTabla';

const COLUMNAS = 'lg:grid-cols-[7rem_minmax(0,1.2fr)_minmax(0,1.2fr)_minmax(0,1.2fr)_7rem]';

function Fila({ p }: { p: PagoDelMes }) {
  const cubre = p.documentos.join(', ') || 'Sin documento';
  const como = `${nombreFormaPagoProveedor(p.forma)} · ${p.cuenta}${p.referencia ? ` · ${p.referencia}` : ''}`;
  return (
    <li className={cn('grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-3.5 py-2.5 text-sm', COLUMNAS)}>
      <span className="hidden text-xs text-muted lg:block">{fechaConAnio(p.fecha)}</span>
      <span className="flex min-h-11 min-w-0 items-center gap-2 lg:min-h-0">
        <Link href={rutaProveedor(p.proveedorId)} className="truncate font-semibold text-dark underline-offset-2 hover:underline">{p.proveedor}</Link>
        {p.anulado && <span className="flex-none rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink" title={p.motivo ?? undefined}>Anulado</span>}
      </span>
      <span className="hidden truncate text-dark lg:block" title={cubre}>{cubre}</span>
      <span className="hidden truncate text-muted lg:block" title={como}>{como}</span>
      <span className={cn('font-semibold', p.anulado ? 'text-muted line-through' : 'text-dark')}><CifraTabla monto={p.monto} /></span>
      <span className="col-span-2 break-words text-xs text-muted lg:hidden">{fechaConAnio(p.fecha)} · {como}<span className="block">{cubre}</span></span>
    </li>
  );
}

export function ListaPagosHechos({ pagos }: { pagos: PagoDelMes[] }) {
  return (
    <div className="overflow-hidden rounded-sheet bg-surface shadow-card ring-1 ring-line">
      <div className={cn('hidden gap-x-3 border-b border-line bg-light/70 px-3.5 py-2 text-xs font-medium uppercase tracking-wide text-muted lg:grid', COLUMNAS)} aria-hidden>
        <span>Fecha</span><span>Proveedor</span><span>Pagó</span><span>Cuenta de origen</span><span className="text-right">Monto</span>
      </div>
      <ul className="divide-y divide-line" aria-label="Pagos a proveedores">{pagos.map((p) => <Fila key={p.id} p={p} />)}</ul>
    </div>
  );
}
