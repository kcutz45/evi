/**
 * PasoRevisarInstante.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso final «Revisar y guardar» de Compra al instante:
 *            resume en una sola frase clara qué va a pasar (inventario,
 *            ruta, pago hoy y saldo), desglosa productos, impuestos y pago.
 *
 * POR QUÉ EXISTE: Evita sorpresas al confirmar; aclara régimen pequeño
 *            (sin IVA separado) vs general, caja cerrada y pago parcial.
 *
 * DEPENDE DE: lib/compraInstante.ts, lib/formatCurrency.ts
 * USADO EN:   components/erp/compras/compraInstante/FlujoCompraInstante.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, FileText, PackageCheck, Truck, Wallet } from 'lucide-react';
import {
  calcularTotalesInstante,
  fechaCorta,
  fraseResumenInstante,
  TEXTO_METODO_INSTANTE,
  validarPagoInstante,
  type DatosCompraInstante,
} from '@/lib/compraInstante';
import { formatCurrency } from '@/lib/formatCurrency';

function TarjetasDetalle({ datos }: { datos: DatosCompraInstante }) {
  const totales = calcularTotalesInstante(datos);
  const cuenta = datos.cuentas.find((c) => c.id === datos.cuentaId);
  const enRuta = datos.tipo === 'en_ruta';
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
      <section className="flex flex-col gap-2 rounded-tile bg-light/70 p-3.5 ring-1 ring-line">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><FileText size={14} aria-hidden /> Proveedor y mercadería</p>
        <p className="text-sm font-semibold text-dark">{datos.proveedorNombre}</p>
        <p className="text-xs text-muted">{datos.regimen === 'pequeno' ? 'Pequeño contribuyente · no separa IVA' : 'Régimen general · incluye IVA 12 %'}</p>
        <p className="text-xs text-muted">{enRuta ? `Va en ruta a ${datos.destinoNombre} · llega ${fechaCorta(datos.fechaLlegada)}` : `Ingresa hoy a ${datos.destinoNombre}`}</p>
      </section>
      <section className="flex flex-col gap-2 rounded-tile bg-light/70 p-3.5 ring-1 ring-line">
        <p className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-muted"><Wallet size={14} aria-hidden /> Pago y saldo</p>
        <div className="flex items-baseline justify-between gap-2 text-sm">
          <span className="text-muted">Pagado ahora</span>
          <span className="tabular font-semibold text-dark">{formatCurrency(totales.pagadoHoy)}</span>
        </div>
        {datos.modalidadPago !== 'credito' && <p className="text-xs text-muted">{TEXTO_METODO_INSTANTE[datos.metodo]} · {cuenta?.nombre ?? 'Sin cuenta'}{datos.referencia ? ` · Ref. ${datos.referencia}` : ''}</p>}
        <div className="flex items-baseline justify-between gap-2 border-t border-line pt-1.5 text-sm">
          <span className="text-muted">Saldo pendiente</span>
          <span className={totales.saldoPendiente > 0 ? 'tabular font-semibold text-gold-ink' : 'tabular font-semibold text-mint-dark'}>
            {totales.saldoPendiente > 0 ? `${formatCurrency(totales.saldoPendiente)} (vence ${fechaCorta(datos.fechaVencimiento)})` : 'Q0.00 (saldada)'}
          </span>
        </div>
      </section>
    </div>
  );
}

function TablaProductos({ datos }: { datos: DatosCompraInstante }) {
  const totales = calcularTotalesInstante(datos);
  return (
    <ul className="divide-y divide-line rounded-tile bg-surface ring-1 ring-line">
      {datos.lineas.map((l) => (
        <li key={l.id} className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 text-sm">
          <span className="min-w-0 flex-1">
            <span className="block truncate font-semibold text-dark">{l.producto}</span>
            <span className="tabular text-xs text-muted">
              {l.cantidad.toLocaleString('en-US')} × {l.presentacion} ({l.factor} u) a {formatCurrency(l.costoPresentacion)}
            </span>
          </span>
          <span className="tabular font-semibold text-dark">{formatCurrency(l.cantidad * l.costoPresentacion)}</span>
        </li>
      ))}
      <li className="flex flex-wrap items-center justify-between gap-2 bg-light/60 px-3.5 py-2.5 text-sm">
        <span className="text-xs text-muted">
          {totales.separaIva
            ? `Subtotal sin IVA ${formatCurrency(totales.subtotalSinIva)} · IVA ${formatCurrency(totales.iva)}`
            : 'Total sin IVA desglosado (pequeño contribuyente)'}
        </span>
        <span className="tabular inline-flex items-center gap-1.5 text-base font-bold text-dark">
          <CheckCircle2 size={16} className="text-mint-dark" aria-hidden /> {formatCurrency(totales.total)}
        </span>
      </li>
    </ul>
  );
}

export function PasoRevisarInstante({ datos }: { datos: DatosCompraInstante }) {
  const errorPago = validarPagoInstante(datos);
  const enRuta = datos.tipo === 'en_ruta';
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">Revisá antes de guardar</h2>
        <p className="text-sm text-muted">Confirmá en una sola vista qué entra y cómo queda el pago.</p>
      </div>
      <div className="flex items-start gap-3 rounded-card bg-primary-soft/60 p-4 ring-1 ring-primary/25">
        <span className="grid size-10 flex-none place-items-center rounded-tile bg-primary text-white">
          {enRuta ? <Truck size={19} aria-hidden /> : <PackageCheck size={19} aria-hidden />}
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold uppercase tracking-wide text-primary">Qué va a pasar</p>
          <p className="mt-0.5 text-sm font-semibold leading-snug text-dark">{fraseResumenInstante(datos)}</p>
        </div>
      </div>
      {errorPago && <p role="alert" className="rounded-tile bg-gold-soft px-3.5 py-2.5 text-sm font-medium text-gold-ink">{errorPago}</p>}
      <TarjetasDetalle datos={datos} />
      <TablaProductos datos={datos} />
    </div>
  );
}
