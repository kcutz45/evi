/**
 * PasoRevisar.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: Paso 4 de "Nuevo producto": resumen de todo antes de
 *            crearlo y una tarjeta con 3 cifras (presentaciones,
 *            códigos, precio desde). Verde si está listo para vender;
 *            dorada si le falta precio.
 *
 * POR QUÉ EXISTE: docs/ERP_DISENO.md (Transom: confirmación con cifras).
 *            Si el servidor rechaza (código repetido…), el error sale
 *            aquí mismo.
 *
 * USADO EN:   components/erp/productos/AsistenteProducto.tsx
 * ---------------------------------------------------------------
 */
'use client';

import { CheckCircle2, ClipboardList, TriangleAlert } from 'lucide-react';
import { cn } from '@/lib/cn';
import { formatCosto, formatCurrency } from '@/lib/formatCurrency';
import type { VistaPreviaProducto } from '@/lib/formatoDatos';
import { NOMBRE_TIPO, type NuevoProducto } from '@/types/catalogo';
import { SeccionErp } from '../SeccionErp';

interface PasoRevisarProps {
  producto: NuevoProducto;
  vista: VistaPreviaProducto;
  // Nombre de la unidad base ("Frasco"), no su código.
  unidad: string;
  // "Bebidas › Gaseosas" o null.
  categoria: string | null;
  conPrecios: boolean;
  // Costo estimado por unidad base (null = no se escribió).
  costo: number | null;
  errorServidor: string | null;
}

function Cifra({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div className="rounded-tile bg-surface p-3">
      <p className="text-xs font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className="text-xl font-semibold">{valor}</p>
    </div>
  );
}

function Listo({ producto, conPrecios }: Pick<PasoRevisarProps, 'producto' | 'conPrecios'>) {
  const precios = producto.presentaciones.map((p) => p.precio).filter((p): p is number => p !== undefined);
  const completo = !conPrecios || precios.length === producto.presentaciones.length;
  const Icon = completo ? CheckCircle2 : TriangleAlert;
  return (
    <div className={cn('flex flex-col gap-3 rounded-card p-4', completo ? 'bg-mint-soft' : 'bg-gold-soft')}>
      <p className={cn('flex items-center gap-2 text-sm font-semibold', completo ? 'text-mint-dark' : 'text-gold-ink')}>
        <Icon size={18} aria-hidden />
        {completo ? 'Listo para vender en cuanto tenga existencia' : 'A alguna presentación le falta precio'}
      </p>
      <div className="grid grid-cols-3 gap-2">
        <Cifra titulo="Presentaciones" valor={String(producto.presentaciones.length)} />
        <Cifra titulo="Códigos" valor={String(producto.presentaciones.filter((p) => p.codigo).length)} />
        <Cifra titulo="Desde" valor={precios.length ? formatCurrency(Math.min(...precios)) : '—'} />
      </div>
    </div>
  );
}

function Dato({ titulo, valor }: { titulo: string; valor: string }) {
  return (
    <div>
      <dt className="text-xs font-medium text-muted">{titulo}</dt>
      <dd className="text-sm font-semibold">{valor}</dd>
    </div>
  );
}

export function PasoRevisar({ producto, vista, unidad, categoria, conPrecios, costo, errorServidor }: PasoRevisarProps) {
  return (
    <SeccionErp Icon={ClipboardList} titulo="Revise antes de crear" ayuda="Después puede archivarlo, pero no borrarlo: queda en la bitácora.">
      <dl className="grid grid-cols-2 gap-4 rounded-tile bg-light p-4 sm:grid-cols-3">
        <Dato titulo="Nombre" valor={vista.nombre} />
        <Dato titulo="Tipo" valor={NOMBRE_TIPO[producto.tipo]} />
        <Dato titulo="Marca" valor={vista.marca || '—'} />
        <Dato titulo="Unidad" valor={unidad} />
        <Dato titulo="Categoría" valor={categoria ?? 'Sin categoría'} />
        <Dato titulo="Código interno" valor={vista.codigo ?? 'Automático'} />
        <Dato titulo="Vencimiento" valor={producto.controlaVencimiento ? 'Lleva lote y fecha' : 'No controla'} />
        {conPrecios && <Dato titulo="Costo estimado" valor={costo === null ? 'Sin costo todavía' : `${formatCosto(costo)} por ${unidad.toLowerCase()}`} />}
      </dl>
      <ul className="divide-y divide-line rounded-tile ring-1 ring-line">
        {producto.presentaciones.map((p) => (
          <li key={p.nombre} className="flex items-center justify-between gap-3 px-4 py-3 text-sm">
            <span className="font-semibold">{p.nombre} <span className="font-normal text-muted">× {p.factor}</span></span>
            <span className="truncate text-xs font-normal text-muted">{p.codigo ?? 'Sin código'}</span>
            <span className="font-semibold">{p.precio !== undefined ? formatCurrency(p.precio) : '—'}</span>
          </li>
        ))}
      </ul>
      <Listo producto={producto} conPrecios={conPrecios} />
      {errorServidor && <p role="alert" className="rounded-tile bg-gold-soft p-3 text-sm font-medium text-gold-ink">{errorServidor}</p>}
    </SeccionErp>
  );
}
