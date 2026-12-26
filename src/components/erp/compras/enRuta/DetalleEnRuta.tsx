/**
 * DetalleEnRuta.tsx
 *
 * PROPÓSITO:  Vista general de un pedido en ruta: cómo va, qué falta por recibir de cada
 *             producto, el total y los botones para recibirlo.
 * POR QUÉ EXISTE: El dueño pidió que al seleccionar un pedido se vea todo su estado
 *             (26-dic-2026). En PC va al lado de la lista; en celular, en una hoja.
 * DEPENDE DE: SeguimientoRuta.tsx, lib/comprasEnRuta.ts
 * USADO EN:   components/erp/compras/enRuta/PantallaEnRuta.tsx
 */
'use client';

import { PackageCheck, PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { esAtrasadaRuta, type CompraEnRuta, type ProductoEnRuta } from '@/lib/comprasEnRuta';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { SeguimientoRuta } from './SeguimientoRuta';
import { EtiquetaLlegada } from './TarjetaEnRuta';

const CIEN = 100;

function FilaProducto({ p }: { p: ProductoEnRuta }) {
  const parte = p.cantidadPedida > 0 ? Math.min(CIEN, (p.cantidadRecibida / p.cantidadPedida) * CIEN) : 0;
  return (
    <li className="flex flex-col gap-1.5 py-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 break-words font-semibold text-dark">{p.nombre}{p.bonificacion && <span className="font-medium text-mint-dark"> · Bonificación</span>}</span>
        <span className="tabular flex-none font-semibold text-dark">{p.bonificacion ? 'Sin costo' : formatCurrency(p.cantidadPedida * p.costoUnitario)}</span>
      </div>
      <p className="text-xs text-muted">Recibido: {p.cantidadRecibida.toLocaleString('es-GT')} de {p.cantidadPedida.toLocaleString('es-GT')} {enPlural(p.cantidadPedida, nombrePresentable(p.presentacion).toLowerCase())}</p>
      {parte > 0 && (
        <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 w-full rounded-full" aria-hidden>
          <rect width={CIEN} height={4} className="fill-track" /><rect width={parte} height={4} className="fill-mint" />
        </svg>
      )}
    </li>
  );
}

interface DetalleEnRutaProps { compra: CompraEnRuta; hoy: string; onRecibir: ((id: string, distinto: boolean) => void) | null }

export function DetalleEnRuta({ compra, hoy, onRecibir }: DetalleEnRutaProps) {
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="tabular text-2xl font-semibold tracking-tight text-dark">{formatCurrency(compra.total)}</p>
        <EtiquetaLlegada compra={compra} hoy={hoy} />
      </div>
      <SeguimientoRuta actual={compra.etapa} tarde={esAtrasadaRuta(compra, hoy)} conTextos />
      <dl className="grid grid-cols-2 gap-3 rounded-card bg-light p-3.5 text-sm">
        <div><dt className="text-xs text-muted">Fecha del pedido</dt><dd className="font-semibold">{fechaCorta(compra.fechaCompra, hoy)}</dd></div>
        <div><dt className="text-xs text-muted">Entrega esperada</dt><dd className="font-semibold">{fechaCorta(compra.fechaEsperada, hoy)}</dd></div>
      </dl>
      <section aria-label="Productos del pedido">
        <h3 className="text-sm font-semibold">Productos</h3>
        <ul className="divide-y divide-line">{compra.productos.map((p) => <FilaProducto key={p.id} p={p} />)}</ul>
      </section>
      {onRecibir && (
        <div className="flex flex-col gap-2">
          <Button className="w-full" icon={<PackageCheck size={17} aria-hidden />} onClick={() => onRecibir(compra.id, false)}>Recibir pedido completo</Button>
          <Button variant="soft" className="w-full" icon={<PencilLine size={16} aria-hidden />} onClick={() => onRecibir(compra.id, true)}>Recibir con diferencias</Button>
        </div>
      )}
    </div>
  );
}
