/**
 * AvisoCompraPendiente.tsx
 *
 * PROPÓSITO:  Avisar que quedó una compra sin terminar, con Continuar y Descartar.
 * POR QUÉ EXISTE: Se guarda sola al salir (hooks/useCompraPendiente.ts); este aviso
 *             permite retomarla desde Comprar o desde el resumen de compras.
 * DEPENDE DE: hooks/useCompraPendiente.ts, lib/formatCurrency.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx, compras/inicio/TableroCompras.tsx
 */
'use client';

import { ClipboardList } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import type { CompraPendiente } from '@/hooks/useCompraPendiente';
import { enPlural } from '@/lib/catalogo';
import { fechaCorta, hoyGT } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';

export function AvisoCompraPendiente({ compra, onContinuar, onDescartar }: { compra: CompraPendiente; onContinuar: () => void; onDescartar: () => void }) {
  const n = compra.lineas.length;
  return (
    <section aria-label="Compra pendiente" className="flex flex-col gap-3 rounded-sheet bg-primary-soft p-4 ring-1 ring-primary/30 sm:flex-row sm:items-center">
      <span className="hidden size-11 flex-none place-items-center rounded-full bg-primary text-white sm:grid"><ClipboardList size={20} aria-hidden /></span>
      <div className="min-w-0 flex-1">
        <h2 className="text-sm font-semibold text-dark">Tiene una compra sin terminar</h2>
        <p className="break-words text-sm text-muted">
          {compra.proveedor || 'Sin proveedor'} · {n} {enPlural(n, 'producto')} · {formatCurrency(compra.total)} · {fechaCorta(compra.fecha, hoyGT())}
        </p>
      </div>
      <div className="grid grid-cols-2 gap-2 sm:flex">
        <Button variant="soft" onClick={onDescartar}>Descartar</Button>
        <Button onClick={onContinuar}>Continuar</Button>
      </div>
    </section>
  );
}
