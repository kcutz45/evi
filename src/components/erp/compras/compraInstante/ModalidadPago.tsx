/**
 * ModalidadPago.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: «¿Pagaste esta compra ahora?» con tres respuestas grandes
 *            (todo, una parte, a crédito) y, si queda saldo, cuánto se
 *            pagó hoy y cuándo vence el resto.
 *
 * POR QUÉ EXISTE: Diseño de Aty (ronda 14, §21 de ERP_CAMBIOS_SESION.md),
 *            ya conectado. Solo pinta: el estado vive en
 *            hooks/useCompraDirecta.ts.
 *
 * DEPENDE DE: lib/compraDirecta.ts, components/ui/Input.tsx
 * USADO EN:   components/erp/compras/compraInstante/PasoDocumentoPago.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Input } from '@/components/ui/Input';
import { cn } from '@/lib/cn';
import { OPCIONES_MODALIDAD, type DocumentoPago, type ModalidadPago } from '@/lib/compraDirecta';
import { formatCurrency } from '@/lib/formatCurrency';

export function ElegirModalidad({ valor, onElegir }: { valor: ModalidadPago; onElegir: (m: ModalidadPago) => void }) {
  return (
    <div role="radiogroup" aria-label="¿Pagaste esta compra ahora?" className="grid grid-cols-1 gap-2 sm:grid-cols-3">
      {OPCIONES_MODALIDAD.map((op) => {
        const activa = valor === op.valor;
        return (
          <button key={op.valor} type="button" role="radio" aria-checked={activa} onClick={() => onElegir(op.valor)}
            className={cn('flex min-h-11 flex-col gap-0.5 rounded-tile p-3 text-left ring-1 transition-colors',
              activa ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-dark ring-line hover:bg-light')}>
            <span className="text-sm font-semibold">{op.titulo}</span>
            <span className={cn('text-xs', activa ? 'opacity-85' : 'text-muted')}>{op.ayuda}</span>
          </button>
        );
      })}
    </div>
  );
}

interface SaldoProps {
  doc: DocumentoPago;
  saldo: number;
  onCambiar: (c: Partial<DocumentoPago>) => void;
}

// Una parte: cuánto hoy y cuánto queda. A crédito: solo cuándo vence.
export function CamposSaldo({ doc, saldo, onCambiar }: SaldoProps) {
  if (doc.modalidad === 'contado') return null;
  return (
    <div className="grid grid-cols-1 gap-3 rounded-tile bg-light/80 p-3 ring-1 ring-line sm:grid-cols-2">
      {doc.modalidad === 'parcial' && (
        <div className="flex flex-col gap-1">
          <Input label="¿Cuánto pagaste hoy?" inputMode="decimal" value={doc.abono} placeholder="Ej. 1000.00"
            onChange={(e) => onCambiar({ abono: e.target.value })} />
          <p className="tabular text-xs font-medium text-muted">Queda por pagar: <strong className="text-dark">{formatCurrency(saldo)}</strong></p>
        </div>
      )}
      <Input type="date" label={doc.modalidad === 'parcial' ? '¿Cuándo vence el resto?' : '¿Cuándo vence?'} value={doc.vence}
        min={doc.fecha} onChange={(e) => onCambiar({ vence: e.target.value })} />
    </div>
  );
}
