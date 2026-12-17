/**
 * CostoProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En la ficha: cada presentación con cuántas unidades trae,
 *            cuánto cuesta, a cuánto se vende y cuánto se gana; el costo
 *            estimado si todavía no hay existencia, y el enlace al Kardex.
 *
 * POR QUÉ EXISTE: Para decidir precios y compras sin salir de la ficha
 *            (pedido del cliente, 17-dic-2026: «ver el costo del producto»).
 *            Solo la ven quienes manejan precios o catálogo: el costo no
 *            es para el mostrador.
 *
 * DEPENDE DE: lib/fichaCosto.ts, lib/inventario.ts, ficha/CostoEstimado.tsx
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import { Boxes } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { cn } from '@/lib/cn';
import { filasPresentaciones, totalFicha, type FilaPresentacion } from '@/lib/fichaCosto';
import { formatCurrency } from '@/lib/formatCurrency';
import { nombreBase } from '@/lib/inventario';
import { rutaKardex } from '@/lib/routes';
import type { FichaProducto } from '@/types/precios';
import { SeccionErp } from '../SeccionErp';
import { CostoEstimado } from './ficha/CostoEstimado';

const COLUMNAS = 'md:grid md:grid-cols-[minmax(0,1.4fr)_repeat(4,minmax(0,1fr))] md:items-center md:gap-3';

function Ganancia({ f }: { f: FilaPresentacion }) {
  const m = f.margen;
  if (!m) return <span className="text-sm font-medium text-muted">—</span>;
  if (m.estado === 'pierde') return <Badge tone="gold">Pierde {formatCurrency(-m.ganancia)}</Badge>;
  return (
    <span className={cn('tabular text-sm font-semibold', m.estado === 'bajo' ? 'text-gold-ink' : 'text-mint-dark')}>
      {formatCurrency(m.ganancia)} <span className="text-xs font-medium">({m.porcentaje}%)</span>
    </span>
  );
}

function Fila({ f, base }: { f: FilaPresentacion; base: string }) {
  const dato = 'flex items-baseline justify-between gap-3 md:block md:text-right';
  const etiqueta = 'text-xs font-medium text-muted md:hidden';
  return (
    <li className={cn(COLUMNAS, 'flex flex-col gap-1.5 rounded-tile bg-light px-3 py-2.5 md:bg-transparent md:py-2')}>
      <p className="text-sm font-semibold text-dark">{f.nombre} <span className="text-xs font-normal text-muted">· {f.codigos} código{f.codigos === 1 ? '' : 's'}</span></p>
      <p className={dato}><span className={etiqueta}>Trae</span><span className="tabular text-sm">{f.factor} {base}</span></p>
      <p className={dato}><span className={etiqueta}>Costo</span><span className="tabular text-sm">{f.costo > 0 ? formatCurrency(f.costo) : '—'}</span></p>
      <p className={dato}><span className={etiqueta}>Precio</span><span className={cn('tabular text-sm font-semibold', f.precio === null && 'text-gold-ink')}>{f.precio === null ? 'Sin precio' : formatCurrency(f.precio)}</span></p>
      <div className={dato}><span className={etiqueta}>Ganancia</span><Ganancia f={f} /></div>
    </li>
  );
}

interface CostoProductoProps {
  ficha: FichaProducto;
  // null = no puede escribir el costo estimado (no maneja precios).
  onCostoEstimado: ((costo: number) => Promise<void>) | null;
}

export function CostoProducto({ ficha, onCostoEstimado }: CostoProductoProps) {
  const p = ficha.producto;
  const base = nombreBase(p).toLowerCase();
  return (
    <SeccionErp Icon={Boxes} titulo="Presentaciones: costo y ganancia" ayuda="Con el precio de la lista principal y el costo promedio de lo que hay.">
      <div className="flex flex-col gap-1.5 md:gap-0 md:divide-y md:divide-line md:rounded-tile md:ring-1 md:ring-line">
        <div className={cn(COLUMNAS, 'hidden bg-light px-3 py-2 text-xs font-medium uppercase tracking-wide text-muted md:grid md:rounded-t-tile')}>
          <span>Presentación</span><span className="text-right">Trae</span><span className="text-right">Costo</span><span className="text-right">Precio</span><span className="text-right">Ganancia</span>
        </div>
        <ul className="flex flex-col gap-1.5 md:gap-0 md:divide-y md:divide-line">
          {filasPresentaciones(ficha).map((f) => <Fila key={f.id} f={f} base={base} />)}
        </ul>
      </div>
      {onCostoEstimado && totalFicha(ficha) === 0 && <CostoEstimado base={base} actual={ficha.costo.promedio} onGuardar={onCostoEstimado} />}
      <Link href={rutaKardex(p.id)} className="inline-flex min-h-11 w-fit items-center rounded-tile px-3 text-sm font-semibold text-primary ring-1 ring-line hover:bg-light lg:min-h-9">
        Ver movimientos (Kardex)
      </Link>
    </SeccionErp>
  );
}
