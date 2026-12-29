/**
 * ListasCuentaProveedor.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Las dos listas de /compras/por-pagar/[id]: «Lo que le debés»
 *            (facturas con saldo) y «Pagos» (con anulados tachados y botón
 *            Anular solo para el Dueño en turnos abiertos).
 *
 * POR QUÉ EXISTE: Punto 24 de docs/ANTIGRAVITY_TAREAS.md. Mantiene el
 *            mismo patrón visual de ListasCuenta.tsx (clientes) y limpia
 *            la vista de impresión.
 *
 * DEPENDE DE: Button, lib/cn.ts, lib/formatCurrency.ts,
 *             lib/porPagarTextos.ts, types/porPagar.ts
 * USADO EN:   components/erp/compras/porPagar/CuentaProveedor.tsx
 * ---------------------------------------------------------------
 */
import { Ban } from 'lucide-react';
import { VacioErp } from '@/components/erp/VacioErp';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { fechaConAnio } from '@/lib/dates';
import { etiquetaDocumento, nombreFormaPagoProveedor, textoVence } from '@/lib/porPagarTextos';
import type { DocumentoPorPagar, PagoProveedorHecho } from '@/types/porPagar';
import { CifraTabla } from '../../CifraTabla';

const SECCION = 'flex flex-col gap-2.5 rounded-sheet bg-surface p-3.5 shadow-card ring-1 ring-line md:p-4 print:bg-white print:text-black print:ring-black/20';
const FILA = 'flex items-start justify-between gap-3 border-t border-line pt-2.5 first:border-t-0 first:pt-0 print:break-inside-avoid print:border-black/15';

function FilaFactura({ d, hoy }: { d: DocumentoPorPagar; hoy: string }) {
  const vence = textoVence(d.vence, hoy);
  return (
    <li className={FILA}>
      <div className="min-w-0 flex-1">
        <p className="text-sm font-semibold text-dark print:text-black">{etiquetaDocumento(d)}</p>
        <p className="text-xs text-muted print:text-black/75">
          {fechaConAnio(d.fecha)}
          {d.vence && (
            <span className={cn(vence.vencido ? 'font-medium text-gold-ink print:text-black' : '')}> · {vence.texto}</span>
          )}
        </p>
        <p className="tabular mt-0.5 text-xs text-muted print:text-black/75">
          Total {formatCurrency(d.total)}{d.pagado > 0 ? ` · Pagado ${formatCurrency(d.pagado)}` : ''}
        </p>
      </div>
      <div className="flex-none text-right">
        <div className="text-sm font-semibold text-dark print:text-black"><CifraTabla monto={d.pendiente} /></div>
        <p className="text-xs text-muted print:text-black/75">Pendiente</p>
      </div>
    </li>
  );
}

export function FacturasPorPagar({ pendientes, hoy }: { pendientes: DocumentoPorPagar[]; hoy: string }) {
  return (
    <section className={SECCION} aria-labelledby="titulo-facturas-debe">
      <h2 id="titulo-facturas-debe" className="text-base font-semibold text-dark print:text-black">Saldo pendiente</h2>
      {pendientes.length === 0 ? (
        <VacioErp compacto mensaje="Sin saldo pendiente." />
      ) : (
        <ul className="flex flex-col gap-3">
          {pendientes.map((d) => <FilaFactura key={d.id} d={d} hoy={hoy} />)}
        </ul>
      )}
    </section>
  );
}

function AccionPago({ p, esDueno, onAnular }: { p: PagoProveedorHecho; esDueno: boolean; onAnular: (p: PagoProveedorHecho) => void }) {
  if (!esDueno || p.estado === 'anulado') return null;
  if (!p.turnoAbierto) {
    return <p className="mt-1.5 text-xs text-muted print:hidden">Corresponde a un turno cerrado: no se puede anular.</p>;
  }
  return (
    <div className="mt-2 print:hidden">
      <Button variant="soft" size="md" icon={<Ban size={14} aria-hidden />} onClick={() => onAnular(p)}
        className="min-h-11 px-3.5 text-gold-ink ring-1 ring-gold-dark/25 hover:bg-gold-soft lg:h-10 lg:min-h-0">
        Anular
      </Button>
    </div>
  );
}

function FilaPago({ p, esDueno, onAnular }: { p: PagoProveedorHecho; esDueno: boolean; onAnular: (p: PagoProveedorHecho) => void }) {
  const anulado = p.estado === 'anulado';
  const docs = p.documentos.map((d) => `${etiquetaDocumento(d)} (${formatCurrency(d.monto)})`).join(', ');
  return (
    <li className={FILA}>
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <p className={cn('text-sm font-medium text-dark print:text-black', anulado && 'text-muted line-through print:text-black/60')}>
            {fechaConAnio(p.fecha)} · {nombreFormaPagoProveedor(p.forma)} ({p.cuenta})
          </p>
          {anulado && <span className="rounded-full bg-gold-soft px-2 py-0.5 text-xs font-medium text-gold-ink print:bg-white print:text-black print:ring-1 print:ring-black/30">Anulado</span>}
        </div>
        {p.referencia && <p className="font-mono text-xs text-muted print:text-black/75">Ref. {p.referencia}</p>}
        {docs && <p className="text-xs text-muted print:text-black/75">A: {docs}</p>}
        {anulado && p.motivoAnulacion && <p className="mt-1 text-xs text-gold-ink print:text-black">Motivo: {p.motivoAnulacion}</p>}
        <AccionPago p={p} esDueno={esDueno} onAnular={onAnular} />
      </div>
      <div className={cn('flex-none text-sm font-semibold', anulado ? 'text-muted line-through print:text-black/60' : 'text-mint-dark print:text-black')}>
        <CifraTabla monto={p.monto} tonoQ={anulado ? 'text-muted' : 'text-mint-dark/80'} />
      </div>
    </li>
  );
}

export function PagosProveedor({ pagos, esDueno, onAnular }: {
  pagos: PagoProveedorHecho[]; esDueno: boolean; onAnular: (p: PagoProveedorHecho) => void;
}) {
  return (
    <section className={SECCION} aria-labelledby="titulo-pagos-proveedor">
      <h2 id="titulo-pagos-proveedor" className="text-base font-semibold text-dark print:text-black">Pagos</h2>
      {pagos.length === 0 ? (
        <VacioErp compacto mensaje="Sin pagos registrados." />
      ) : (
        <ul className="flex flex-col gap-3">
          {pagos.map((p) => <FilaPago key={p.id} p={p} esDueno={esDueno} onAnular={onAnular} />)}
        </ul>
      )}
    </section>
  );
}
