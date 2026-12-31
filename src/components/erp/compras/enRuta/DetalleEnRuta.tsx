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

import { CifraTabla } from '@/components/erp/CifraTabla';
import { ClipboardCheck, PackageCheck, PencilLine } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { useVeCostos } from '@/hooks/useVeCostos';
import { enPlural, nombrePresentable } from '@/lib/catalogo';
import { esAtrasadaRuta, TEXTO_PAGO_RUTA, type CompraEnRuta, type ProductoEnRuta } from '@/lib/comprasEnRuta';
import { fechaCorta } from '@/lib/dates';
import { formatCurrency } from '@/lib/formatCurrency';
import { SeguimientoRuta } from './SeguimientoRuta';
import { EtiquetaLlegada } from './TarjetaEnRuta';

const CIEN = 100;

function FilaProducto({ p, veCostos }: { p: ProductoEnRuta; veCostos: boolean }) {
  const parte = p.cantidadPedida > 0 ? Math.min(CIEN, (p.cantidadRecibida / p.cantidadPedida) * CIEN) : 0;
  return (
    <li className="flex flex-col gap-1.5 py-3">
      <div className="flex items-baseline justify-between gap-3 text-sm">
        <span className="min-w-0 break-words font-semibold text-dark">{p.nombre}{p.bonificacion && <span className="font-medium text-mint-dark"> · Bonificación</span>}</span>
        {veCostos && <span className="tabular flex-none font-semibold text-dark">{p.bonificacion ? 'Sin costo' : <CifraTabla monto={p.cantidadPedida * p.costoUnitario} />}</span>}
      </div>
      <p className="text-xs text-muted">Recibido: {p.cantidadRecibida.toLocaleString('es-GT')} de {p.cantidadPedida.toLocaleString('es-GT')} {enPlural(p.cantidadPedida, nombrePresentable(p.presentacion).toLowerCase())}{p.cantidadResuelta > 0 && ` · No llegaron ${p.cantidadResuelta.toLocaleString('es-GT')}`}</p>
      {parte > 0 && (
        <svg viewBox="0 0 100 4" preserveAspectRatio="none" className="h-1.5 w-full rounded-full" aria-hidden>
          <rect width={CIEN} height={4} className="fill-track" /><rect width={parte} height={4} className="fill-mint" />
        </svg>
      )}
    </li>
  );
}

// Lo que el rol puede hacer con una entrega.
export interface AccionesRuta {
  recibe: boolean;
  revisa: boolean;
  // Resolver lo que no va a llegar. Sin el SQL 61 solo se da por perdido, y solo si la compra está pagada.
  cierra: boolean;
  onAbrir: (id: string, distinto: boolean) => void;
  onCerrar: (id: string) => void;
}

const sePuedeResolver = (c: CompraEnRuta) => c.resuelveFaltantes || (c.etapa === 2 && c.estadoPago === 'pagada');

function Acciones({ compra, a }: { compra: CompraEnRuta; a: AccionesRuta }) {
  const comprada = compra.origen === 'compra_directa';
  if (!comprada && a.recibe) {
    return (
      <div className="flex flex-col gap-2">
        <Button className="w-full" icon={<PackageCheck size={17} aria-hidden />} onClick={() => a.onAbrir(compra.id, false)}>Recibir pedido completo</Button>
        <Button variant="soft" className="w-full" icon={<PencilLine size={16} aria-hidden />} onClick={() => a.onAbrir(compra.id, true)}>Recibir con diferencias</Button>
      </div>
    );
  }
  if (!a.revisa) return null;
  return (
    <div className="flex flex-col gap-2">
      <Button className="w-full" icon={<ClipboardCheck size={17} aria-hidden />} onClick={() => a.onAbrir(compra.id, false)}>Revisar la entrega</Button>
      {comprada && a.cierra && sePuedeResolver(compra) && <Button variant="soft" className="w-full" onClick={() => a.onCerrar(compra.id)}>Cerrar los faltantes</Button>}
    </div>
  );
}

function Dato({ etiqueta, valor }: { etiqueta: string; valor: string | null }) {
  if (!valor) return null;
  return <div className="min-w-0"><dt className="text-xs text-muted">{etiqueta}</dt><dd className="break-words font-semibold">{valor}</dd></div>;
}

export function DetalleEnRuta({ compra, hoy, acciones }: { compra: CompraEnRuta; hoy: string; acciones: AccionesRuta }) {
  const comprada = compra.origen === 'compra_directa';
  const veCostos = useVeCostos();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        {veCostos && <p className="tabular text-2xl font-semibold tracking-tight text-dark">{formatCurrency(compra.total)}</p>}
        <EtiquetaLlegada compra={compra} hoy={hoy} />
      </div>
      <SeguimientoRuta actual={compra.etapa} tarde={esAtrasadaRuta(compra, hoy)} conTextos />
      <dl className="grid grid-cols-2 gap-3 rounded-card bg-light p-3.5 text-sm">
        <Dato etiqueta={comprada ? 'Fecha de la compra' : 'Fecha del pedido'} valor={fechaCorta(compra.fechaCompra, hoy)} />
        <Dato etiqueta="Entrega esperada" valor={fechaCorta(compra.fechaEsperada, hoy)} />
        <Dato etiqueta={comprada ? 'Compró' : 'Pidió'} valor={compra.compro} />
        <Dato etiqueta="Pago" valor={TEXTO_PAGO_RUTA[compra.estadoPago]} />
        <Dato etiqueta="Entregas revisadas" valor={compra.revisaron} />
      </dl>
      <section aria-label="Productos de la entrega">
        <h3 className="text-sm font-semibold">Productos</h3>
        <ul className="divide-y divide-line">{compra.productos.map((p) => <FilaProducto key={p.id} p={p} veCostos={veCostos} />)}</ul>
      </section>
      <Acciones compra={compra} a={acciones} />
    </div>
  );
}
