/**
 * PasoDocumentoPago.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso «Documento y pago» de Nueva compra: qué comprobante
 *            dieron, su total y fecha, y si se pagó todo, una parte o
 *            quedó a crédito (con la cuenta y el medio si se pagó).
 *
 * POR QUÉ EXISTE: Antes esto era otra pantalla después de guardar la
 *            mercadería. Ahora va dentro del asistente y todo se guarda
 *            junto al final. Solo pinta: el estado vive en
 *            hooks/useCompraDirecta.ts.
 *
 * DEPENDE DE: components/erp/compras/CamposPago.tsx, ./ModalidadPago.tsx
 * USADO EN:   app/(erp)/compras/directa/page.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { Input } from '@/components/ui/Input';
import type { FormaCompraDirecta } from '@/hooks/useCompraDirecta';
import { cn } from '@/lib/cn';
import { pagoDeHoy } from '@/lib/compraDirecta';
import { TEXTO_TIPO } from '@/lib/facturas';
import { formatCurrency } from '@/lib/formatCurrency';
import type { TipoDocumento } from '@/types/facturas';
import { EstadoErp } from '../../EstadoErp';
import { Segmentado } from '../../Segmentado';
import { CamposPago } from '../CamposPago';
import { CamposSaldo, ElegirModalidad } from './ModalidadPago';

const TIPOS = (Object.keys(TEXTO_TIPO) as TipoDocumento[]).map((t) => ({ valor: t, texto: TEXTO_TIPO[t] }));

function Comprobante({ c }: { c: FormaCompraDirecta }) {
  const { doc, cambiar } = c;
  return (
    <section className="flex flex-col gap-3">
      <h2 className="text-base font-semibold tracking-tight">Comprobante</h2>
      <Segmentado etiqueta="Documento" opciones={TIPOS} valor={doc.tipo} onCambiar={(tipo) => cambiar({ tipo })} />
      {doc.tipo !== 'sin_documento' && (
        <div className={cn('grid gap-3', doc.tipo === 'factura' && 'sm:grid-cols-[9rem_1fr]')}>
          {doc.tipo === 'factura' && <Input label="Serie (opcional)" value={doc.serie} autoComplete="off" onChange={(e) => cambiar({ serie: e.target.value.toUpperCase() })} />}
          <Input label={doc.tipo === 'factura' ? 'Número de factura' : 'Número de recibo'} value={doc.numero} autoComplete="off"
            onChange={(e) => cambiar({ numero: e.target.value })} hint="Si no lo tenés a mano, dejalo vacío y lo anotás después en Compras registradas." />
        </div>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Total del comprobante" inputMode="decimal" value={c.total} onChange={(e) => c.setTotalEscrito(e.target.value)}
          hint={c.separa && c.montos.iva > 0 ? `Trae ${formatCurrency(c.montos.iva)} de IVA incluido.` : 'Viene de los productos; cambialo si el papel dice otra cosa.'} />
        <Input label="Fecha del comprobante" type="date" value={doc.fecha} onChange={(e) => cambiar({ fecha: e.target.value })} />
      </div>
    </section>
  );
}

function Pago({ c }: { c: FormaCompraDirecta }) {
  const total = c.montos.total;
  const saldo = Math.max(0, total - pagoDeHoy(c.doc, total));
  if (c.cuentas.isLoading && c.cuentas.data.length === 0) return <EstadoErp tipo="cargando" />;
  if (c.cuentas.error) return <EstadoErp tipo="error" titulo="No pudimos cargar las cuentas" mensaje={c.cuentas.error} onReintentar={c.cuentas.recargar} />;
  return (
    <section className="flex flex-col gap-3 border-t border-line pt-4">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-base font-semibold tracking-tight">¿Pagaste esta compra ahora?</h2>
        <span className="tabular whitespace-nowrap rounded-tile bg-light px-3 py-1 text-sm font-semibold ring-1 ring-line">Total: {formatCurrency(total)}</span>
      </div>
      <ElegirModalidad valor={c.doc.modalidad} onElegir={(modalidad) => c.cambiar({ modalidad })} />
      {c.doc.modalidad !== 'credito' && <CamposPago cuentas={c.cuentas.data} pago={c.pago} onCambiar={c.cambiarPago} />}
      <CamposSaldo doc={c.doc} saldo={saldo} onCambiar={c.cambiar} />
    </section>
  );
}

export function PasoDocumentoPago({ c }: { c: FormaCompraDirecta }) {
  return (
    <div className="flex flex-col gap-4">
      <Comprobante c={c} />
      <Pago c={c} />
      {c.marcar && c.falta && <p role="alert" className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">{c.falta}</p>}
    </div>
  );
}
