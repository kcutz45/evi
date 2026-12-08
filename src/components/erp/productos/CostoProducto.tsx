/**
 * CostoProducto.tsx
 * ---------------------------------------------------------------
 * PROPÓSITO: En la ficha: cuánto hay y dónde, cuánto cuesta (promedio
 *            y última entrada), cuánto vale lo que hay y cuánto se gana
 *            en cada presentación con el precio de la lista principal.
 *
 * POR QUÉ EXISTE: Para decidir precios y compras sin salir de la ficha.
 *            Solo la ven quienes manejan precios o catálogo: el costo no
 *            es para el mostrador.
 *
 * DEPENDE DE: lib/margen.ts, lib/inventario.ts
 * USADO EN:   components/erp/precios/FichaProducto.tsx
 * ---------------------------------------------------------------
 */
import { Boxes } from 'lucide-react';
import Link from 'next/link';
import { Badge } from '@/components/ui/Badge';
import { formatCurrency } from '@/lib/formatCurrency';
import { enPresentaciones, nombreBase } from '@/lib/inventario';
import { margenDe, type Margen } from '@/lib/margen';
import { RUTA_INVENTARIO_INICIAL, rutaKardex } from '@/lib/routes';
import type { FichaProducto } from '@/types/precios';
import { SeccionErp } from '../SeccionErp';

function Cifra({ titulo, valor, detalle }: { titulo: string; valor: string; detalle?: string }) {
  return (
    <div className="rounded-tile bg-light p-3">
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted">{titulo}</p>
      <p className="text-lg font-semibold">{valor}</p>
      {detalle && <p className="text-xs font-normal text-muted">{detalle}</p>}
    </div>
  );
}

function EstadoMargen({ m }: { m: Margen | null }) {
  if (!m) return <span className="text-xs font-medium text-muted">—</span>;
  if (m.estado === 'pierde') return <Badge tone="gold">Pierde {formatCurrency(-m.ganancia)}</Badge>;
  return (
    <span className="flex flex-col items-end">
      <span className="text-sm font-semibold text-mint-dark">+{formatCurrency(m.ganancia)}</span>
      {m.estado === 'bajo' ? <Badge tone="gold">Margen bajo {m.porcentaje}%</Badge> : <span className="text-xs font-medium text-muted">{m.porcentaje}%</span>}
    </span>
  );
}

function Margenes({ ficha }: { ficha: FichaProducto }) {
  return (
    <ul className="flex flex-col divide-y divide-line">
      {ficha.producto.presentaciones.map((p) => {
        const costo = ficha.costo.promedio * p.factor;
        return (
          <li key={p.id} className="flex items-center justify-between gap-3 py-2.5">
            <div className="min-w-0">
              <p className="truncate text-sm font-semibold">{p.nombre}</p>
              <p className="text-xs font-normal text-muted">
                Cuesta {formatCurrency(costo)} · se vende en {p.precio !== null ? formatCurrency(p.precio) : 'sin precio'}
              </p>
            </div>
            <EstadoMargen m={margenDe(p.precio, costo)} />
          </li>
        );
      })}
    </ul>
  );
}

export function CostoProducto({ ficha }: { ficha: FichaProducto }) {
  const p = ficha.producto;
  const total = ficha.existencia.reduce((t, x) => t + x.cantidad, 0);
  const base = nombreBase(p).toLowerCase();
  const { promedio, ultimo } = ficha.costo;
  return (
    <SeccionErp Icon={Boxes} titulo="Costo y existencia" ayuda="Lo que hay, lo que te cuesta y lo que ganás con el precio de la lista principal.">
      <div className="grid grid-cols-2 gap-2 lg:grid-cols-4">
        <Cifra titulo="Hay" valor={enPresentaciones(total, p)} detalle={ficha.existencia.map((x) => `${x.ubicacion}: ${x.cantidad} ${base}`).join(' · ') || undefined} />
        <Cifra titulo={`Costo por ${base}`} valor={promedio > 0 ? formatCurrency(promedio) : 'Sin costo'} detalle="Promedio de lo que hay" />
        <Cifra titulo="Último costo" valor={ultimo > 0 ? formatCurrency(ultimo) : '—'} detalle={ultimo === 0 ? 'Sale con la primera compra' : ultimo > promedio ? 'Subió: revisá tus precios' : undefined} />
        <Cifra titulo="Vale lo que hay" valor={formatCurrency(Math.round(total * promedio * 100) / 100)} />
      </div>
      {promedio > 0 ? <Margenes ficha={ficha} /> : (
        <p className="rounded-tile bg-gold-soft px-3 py-2 text-sm font-medium text-gold-ink">
          Todavía no sabemos cuánto te cuesta. <Link href={RUTA_INVENTARIO_INICIAL} className="underline">Cargá el inventario inicial</Link> o una compra.
        </p>
      )}
      {p.minimo > 0 && total < p.minimo && <p className="text-sm font-medium text-gold-dark">Hay menos del mínimo ({p.minimo} {base}): toca pedir.</p>}
      <Link href={rutaKardex(p.id)} className="inline-flex min-h-11 w-fit items-center rounded-tile px-3 text-sm font-semibold text-primary ring-1 ring-line hover:bg-light md:min-h-9">
        Ver movimientos (Kardex)
      </Link>
    </SeccionErp>
  );
}
