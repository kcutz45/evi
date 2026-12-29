/**
 * ResumenCompraDirecta.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Arriba de «Revisar y guardar» en Nueva compra: una sola
 *            frase de lo que va a pasar (a dónde entra, cuánto se paga,
 *            de qué cuenta y cuánto queda por pagar).
 *
 * POR QUÉ EXISTE: Diseño de Aty (ronda 14): antes de guardar se lee en
 *            una línea, sin sumar de cabeza. Solo pinta.
 *
 * DEPENDE DE: lib/compraDirecta.ts
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Info } from 'lucide-react';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { fraseCompraDirecta } from '@/lib/compraDirecta';
import { numeroDocumento } from '@/lib/facturas';

// «Factura A1B2-123», «Recibo 101», «Factura sin número» o «Sin documento».
function textoDocumento({ tipo, serie, numero }: FormaCompraDirecta['doc']): string {
  if (tipo === 'sin_documento') return 'Sin documento';
  if (!numero.trim()) return `${tipo === 'factura' ? 'Factura' : 'Recibo'} sin número`;
  const texto = numeroDocumento(tipo, serie.trim(), numero.trim());
  return tipo === 'factura' ? `Factura ${texto}` : texto;
}

export function ResumenCompraDirecta({ c, ubicacion }: { c: FormaCompraDirecta; ubicacion: string }) {
  const documento = textoDocumento(c.doc);
  return (
    <section aria-label="Resumen de la operación" className="mb-3.5 flex items-start gap-2.5 rounded-tile bg-primary-soft/60 p-3 ring-1 ring-primary/20">
      <Info size={20} className="mt-0.5 flex-none text-primary" aria-hidden />
      <div className="flex min-w-0 flex-col gap-1">
        <p className="text-xs font-semibold uppercase tracking-wide text-primary">Resumen de la operación</p>
        <p className="text-sm font-semibold text-dark">{fraseCompraDirecta(ubicacion, c.doc, c.montos.total, c.pago, c.cuentas.data)}</p>
        <p className="text-xs text-muted">Comprobante: {documento}</p>
      </div>
    </section>
  );
}
