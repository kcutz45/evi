/**
 * FilaKardex.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Un movimiento del Kardex: qué documento, cuándo, de dónde a
 *            dónde, cuánto entró o salió y con cuánto quedó.
 *
 * POR QUÉ EXISTE: La base habla de "Tienda → Pérdidas"; la tienda
 *            entiende "salieron 3, quedan 12". En PC va en columnas que
 *            usan todo el ancho; en el celular se apila.
 *
 * USADO EN:   components/erp/kardex/KardexProducto.tsx
 * ---------------------------------------------------------------
 */
import { ArrowRight } from 'lucide-react';
import type { ReactNode } from 'react';
import { APP_TIME_ZONE } from '@/lib/constants';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreLote } from '@/lib/lotes';
import type { FilaKardex as Fila } from '@/types/kardex';

// Documento ancho, camino, motivo y tres números a la derecha.
const COLUMNAS = 'lg:grid-cols-[minmax(0,1.4fr)_minmax(0,1.3fr)_minmax(0,1.8fr)_6rem_7rem_6rem]';

const FECHA = new Intl.DateTimeFormat('es-GT', {
  timeZone: APP_TIME_ZONE, day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
});

function Cantidad({ fila }: { fila: Fila }) {
  if (fila.traslado) return <p className="tabular whitespace-nowrap text-lg font-semibold text-muted">{fila.cantidad} movidas</p>;
  if (fila.entrada > 0) return <p className="tabular whitespace-nowrap text-lg font-semibold text-mint-dark">+{fila.entrada}</p>;
  if (fila.salida > 0) return <p className="tabular whitespace-nowrap text-lg font-semibold text-gold-dark">−{fila.salida}</p>;
  return <p className="tabular whitespace-nowrap text-lg font-semibold text-muted">{fila.cantidad}</p>;
}

// Celda con título pequeño: en PC hace de encabezado de columna.
function Celda({ titulo, children, className }: { titulo: string; children: ReactNode; className?: string }) {
  return (
    <div className={cn('min-w-0', className)}>
      <p className="text-xs font-medium uppercase tracking-wide text-muted lg:hidden">{titulo}</p>
      {children}
    </div>
  );
}

// Encabezado de las columnas (solo en PC; en el celular cada celda trae el suyo).
export function EncabezadoKardex() {
  return (
    <div className={cn(COLUMNAS, 'hidden px-4 text-xs font-medium uppercase tracking-wide text-muted lg:grid')}>
      <span>Documento</span><span>De → a</span><span>Motivo</span><span className="text-right">Cantidad</span>
      <span className="text-right">Quedan</span><span className="text-right">Costo c/u</span>
    </div>
  );
}

export function FilaKardex({ fila, base }: { fila: Fila; base: string }) {
  return (
    <li className={cn(COLUMNAS, 'grid grid-cols-2 items-center gap-x-4 gap-y-2 rounded-card bg-surface p-4 ring-1 ring-line')}>
      <div className="col-span-2 min-w-0 lg:col-span-1">
        <p className="font-semibold">{fila.documento}</p>
        <p className="text-xs font-medium text-muted">{FECHA.format(new Date(fila.fecha))}</p>
      </div>
      <Celda titulo="De → a">
        <p className="inline-flex flex-wrap items-center gap-1 text-sm font-normal">
          {fila.de} <ArrowRight size={12} aria-label="a" /> {fila.a}
        </p>
        {fila.lote && <p className="text-xs font-medium text-muted">Lote {nombreLote(fila.lote)}</p>}
      </Celda>
      <Celda titulo="Motivo">
        <p className={cn('text-sm font-normal', fila.nota ? 'italic' : 'text-muted')}>{fila.nota ? `“${fila.nota}”` : '—'}</p>
      </Celda>
      <Celda titulo="Cantidad" className="lg:text-right"><Cantidad fila={fila} /></Celda>
      <Celda titulo="Quedan" className="lg:text-right">
        <p className={cn('tabular whitespace-nowrap font-semibold', fila.saldo > 0 ? 'text-dark' : 'text-muted')}>{fila.saldo} <span className="text-xs font-medium text-muted">{base}</span></p>
      </Celda>
      <Celda titulo="Costo c/u" className="lg:text-right">
        <p className="tabular whitespace-nowrap text-sm font-medium">{fila.costo > 0 ? formatCurrency(fila.costo) : '—'}</p>
      </Celda>
    </li>
  );
}
