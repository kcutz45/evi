/**
 * ResumenNuevaCompra.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Último paso de «Nueva compra» (Puntos 68.1 y 68.4): muestra
 *            el destino claro (entra al inventario o queda en ruta con
 *            fecha), líneas de productos, total y modalidad de pago.
 *
 * POR QUÉ EXISTE: Deja explícito antes de confirmar si los productos
 *            entran hoy o quedan en ruta, y aclara que el comprobante y
 *            el pago se completan en el siguiente paso de facturación.
 *
 * DEPENDE DE: lib/cn.ts, lib/formatCurrency.ts, lib/nuevaCompra.ts
 * USADO EN:   app/(erp)/muestra-compras/VistaMuestraCompras.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { FileText, Store, Truck, Warehouse } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCurrency } from '@/lib/formatCurrency';
import { resumenDestinoCompra, type DatosNuevaCompra, type FormaPagoPrevista } from '@/lib/nuevaCompra';

interface ResumenNuevaCompraProps {
  datos: DatosNuevaCompra;
  onFormaPago?: (forma: FormaPagoPrevista) => void;
}

function BannerDestino({ datos }: { datos: DatosNuevaCompra }) {
  const Icon = datos.tipo === 'en_ruta' ? Truck : datos.destinoVendible ? Store : Warehouse;
  const enRuta = datos.tipo === 'en_ruta';
  return (
    <div className={cn('flex items-start gap-3 rounded-tile px-4 py-3.5 ring-1',
      enRuta ? 'bg-gold-soft/70 text-gold-ink ring-gold/40' : 'bg-primary-soft text-dark ring-primary/25')}>
      <span className={cn('grid size-11 flex-none place-items-center rounded-full text-white',
        enRuta ? 'bg-gold-dark' : 'bg-primary')}>
        <Icon size={20} aria-hidden />
      </span>
      <div className="min-w-0">
        <p className={cn('text-xs font-semibold uppercase tracking-wide', enRuta ? 'text-gold-ink' : 'text-primary')}>
          {enRuta ? 'Compra en ruta' : 'Ingreso inmediato'}
        </p>
        <p className="mt-0.5 text-base font-semibold leading-snug text-dark">
          {resumenDestinoCompra(datos.tipo, datos.destinoNombre, datos.fechaLlegada)}
        </p>
      </div>
    </div>
  );
}

function BloquePago({ forma, onCambiar }: { forma: FormaPagoPrevista; onCambiar?: (f: FormaPagoPrevista) => void }) {
  const opciones: { id: FormaPagoPrevista; label: string }[] = [
    { id: 'contado', label: 'Pagada al contado' },
    { id: 'credito', label: 'A crédito' },
  ];
  return (
    <div className="flex flex-col gap-2.5 rounded-tile bg-light p-3.5 ring-1 ring-line">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-dark">Modalidad de pago prevista</span>
        <div className="flex flex-wrap gap-2">
          {opciones.map((o) => (
            <button key={o.id} type="button" aria-pressed={forma === o.id} onClick={() => onCambiar?.(o.id)}
              className={cn('min-h-11 rounded-tile px-3.5 text-sm font-medium ring-1 transition-colors lg:h-9 lg:min-h-0',
                forma === o.id ? 'bg-fuerte text-fuerte-ink ring-fuerte' : 'bg-surface text-muted ring-line hover:text-dark')}>
              {o.label}
            </button>
          ))}
        </div>
      </div>
      <p className="flex items-start gap-2 text-xs text-muted">
        <FileText size={14} className="mt-0.5 flex-none" aria-hidden />
        <span>El número de factura o recibo y el registro final del pago (contado o crédito) se confirman en la pantalla siguiente.</span>
      </p>
    </div>
  );
}

export function ResumenNuevaCompra({ datos, onFormaPago }: ResumenNuevaCompraProps) {
  return (
    <div className="flex flex-col gap-4">
      <div>
        <h2 className="text-xl font-semibold tracking-tight text-dark">Revisá y confirmá la compra</h2>
        <p className="text-sm font-normal text-muted">
          Proveedor: <strong className="font-semibold text-dark">{datos.proveedorNombre}</strong>
          {datos.proveedorSinRegistrar && ' (sin registrar en catálogo)'}
        </p>
      </div>
      <BannerDestino datos={datos} />
      <ul className="divide-y divide-line rounded-tile bg-surface ring-1 ring-line">
        {datos.lineas.map((l) => (
          <li key={l.clave} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <div className="min-w-0">
              <p className="truncate font-medium text-dark">
                {l.cantidad} {l.presentacionNombre.toLowerCase()} · {l.productoNombre}
              </p>
              <p className="tabular text-xs text-muted">
                {formatCurrency(l.costoUnitario)} c/u · {l.cantidad * l.factor} unidades base
                {l.bonificaciones > 0 ? ` · +${l.bonificaciones} bonificadas` : ''}
              </p>
            </div>
            <span className="tabular shrink-0 whitespace-nowrap font-semibold text-dark">{formatCurrency(l.subtotal)}</span>
          </li>
        ))}
      </ul>
      <div className="flex items-baseline justify-between gap-3 rounded-tile bg-light px-4 py-3 ring-1 ring-line">
        <span className="text-sm font-medium text-muted">{datos.lineas.length} producto{datos.lineas.length === 1 ? '' : 's'} · Total con IVA</span>
        <span className="tabular whitespace-nowrap text-xl font-semibold text-dark">{formatCurrency(datos.total)}</span>
      </div>
      <BloquePago forma={datos.formaPagoPrevista} onCambiar={onFormaPago} />
    </div>
  );
}
